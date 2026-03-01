from fastapi import FastAPI, Depends, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import create_engine, inspect, text
from typing import List
import re
import os
from dotenv import load_dotenv

load_dotenv()

from database import engine, Base, get_db
import models

# Import our new LLM/Vector/Parser services
import pdf_processor
import vector_store
import agent

def _ensure_schema():
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    if "papers" in inspector.get_table_names():
        columns = {c["name"] for c in inspector.get_columns("papers")}
        if "file_path" not in columns:
            with engine.connect() as conn:
                conn.execute(text("ALTER TABLE papers ADD COLUMN file_path TEXT"))

_ensure_schema()

app = FastAPI(title="ReSearch AI API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For hackathon, allow all
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to ReSearch AI API"}

def _fallback_chunks_from_db(db: Session, paper_id: str, top_k: int) -> List[str]:
    paper = db.query(models.Paper).filter(models.Paper.id == paper_id).first()
    if not paper or not paper.extracted_text:
        return []
    chunks = pdf_processor.chunk_text(paper.extracted_text)
    return chunks[:top_k]


def _rank_chunks_by_query(chunks: List[str], query: str, top_k: int) -> List[str]:
    """Simple keyword-overlap ranker to keep retrieval strictly paper-local and fast."""
    if not chunks:
        return []
    terms = [t for t in re.findall(r"[a-zA-Z0-9]+", query.lower()) if len(t) > 2]
    if not terms:
        return chunks[:top_k]

    scored = []
    for chunk in chunks:
        low = chunk.lower()
        score = 0
        for term in terms:
            if term in low:
                score += 1
        scored.append((score, chunk))

    scored.sort(key=lambda x: x[0], reverse=True)
    ranked = [chunk for score, chunk in scored if score > 0]
    if len(ranked) < top_k:
        ranked.extend([c for _, c in scored if c not in ranked])
    return ranked[:top_k]


def process_file_background(file_bytes: bytes, paper_id: str):
    """
    Background worker: Extracts text, chunks, embeds, and tracks DAG status.
    Creates its own database session to avoid dependency lifecycle issues.
    """
    from database import SessionLocal
    from sqlalchemy.orm.attributes import flag_modified
    db = SessionLocal()
    try:
        paper = db.query(models.Paper).filter(models.Paper.id == paper_id).first()
        # 1. Update DAG: Extracting
        workflow = db.query(models.Workflow).filter(models.Workflow.paper_id == paper_id).first()
        if workflow:
            dag = dict(workflow.dag_data)
            dag["nodes"][1]["data"]["status"] = "running"
            workflow.dag_data = dag
            flag_modified(workflow, "dag_data")
            db.commit()

        # Extract & Chunk
        chunks_metadata = pdf_processor.process_pdf(file_bytes)
        if paper:
            paper.extracted_text = "\n\n".join([c["text"] for c in chunks_metadata])
            paper.status = "processing"
            db.commit()

        if workflow:
            dag = dict(workflow.dag_data)
            dag["nodes"][1]["data"]["status"] = "completed"
            dag["nodes"][2]["data"]["status"] = "running"
            workflow.dag_data = dag
            flag_modified(workflow, "dag_data")
            db.commit()

        # 2. Embed & Upsert (or fallback to non-vector mode)
        inserted_count = vector_store.insert_chunks(paper_id, chunks_metadata)

        if workflow:
            dag = dict(workflow.dag_data)
            dag["nodes"][2]["data"]["status"] = "completed" if inserted_count > 0 else "completed"
            workflow.dag_data = dag
            flag_modified(workflow, "dag_data")
            db.commit()

        if paper:
            paper.status = "ready" if inserted_count > 0 else "ready"
        db.commit()
    except Exception as e:
        print(f"Background processing error: {e}")
        paper = db.query(models.Paper).filter(models.Paper.id == paper_id).first()
        if paper:
            paper.status = "failed"
        error_workflow = db.query(models.Workflow).filter(models.Workflow.paper_id == paper_id).first()
        if error_workflow:
            dag = dict(error_workflow.dag_data)
            dag["nodes"][1]["data"]["status"] = "error"
            error_workflow.dag_data = dag
            flag_modified(error_workflow, "dag_data")
            db.commit()
    finally:
        db.close()

@app.post("/api/upload")
async def upload_paper(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    file_bytes = await file.read()

    upload_dir = os.path.join(os.path.dirname(__file__), "uploads")
    os.makedirs(upload_dir, exist_ok=True)
    
    # 1. Create Paper record
    db_paper = models.Paper(title=file.filename)
    db.add(db_paper)
    db.commit()
    db.refresh(db_paper)

    file_path = os.path.join(upload_dir, f"{db_paper.id}.pdf")
    with open(file_path, "wb") as f:
        f.write(file_bytes)
    db_paper.file_path = file_path
    db.commit()

    # 2. Create Workflow record
    initial_dag = {
        "nodes": [
            {"id": "upload", "type": "default", "position": {"x": 250, "y": 0}, "data": {"label": "Upload PDF", "status": "completed"}},
            {"id": "extract", "type": "default", "position": {"x": 250, "y": 100}, "data": {"label": "Extract Text", "status": "pending"}},
            {"id": "embed", "type": "default", "position": {"x": 250, "y": 200}, "data": {"label": "Embed Vectors", "status": "pending"}},
        ],
        "edges": [
            {"id": "e1-2", "source": "upload", "target": "extract"},
            {"id": "e2-3", "source": "extract", "target": "embed"},
        ]
    }
    db_workflow = models.Workflow(paper_id=db_paper.id, name="Default Processing", dag_data=initial_dag)
    db.add(db_workflow)
    db.commit()
    db.refresh(db_workflow)

    # 3. Trigger background extraction task here
    background_tasks.add_task(process_file_background, file_bytes, str(db_paper.id))

    return {"paper_id": db_paper.id, "workflow_id": db_workflow.id, "message": "Upload successful"}

@app.get("/api/papers/{paper_id}/file")
def get_paper_file(paper_id: str, db: Session = Depends(get_db)):
    if paper_id == "demo-1" or paper_id.startswith("demo-"):
        # Fallback for demo IDs to prevent 404s breaking the UI
        upload_dir = os.path.join(os.path.dirname(__file__), "uploads")
        if os.path.exists(upload_dir):
            for f in os.listdir(upload_dir):
                if f.endswith(".pdf"):
                    return FileResponse(os.path.join(upload_dir, f), media_type="application/pdf")

    paper = db.query(models.Paper).filter(models.Paper.id == paper_id).first()
    if not paper or not paper.file_path or not os.path.exists(paper.file_path):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(paper.file_path, media_type="application/pdf")


class CompareRequest(BaseModel):
    paper_ids: List[str]

class LitReviewRequest(BaseModel):
    paper_ids: List[str]
    topic: str

class GapFindRequest(BaseModel):
    paper_id: str

class ValidateRequest(BaseModel):
    paper_id: str
    claim: str

@app.get("/api/workflow/{paper_id}")
def get_workflow(paper_id: str, db: Session = Depends(get_db)):
    if paper_id == "demo-1" or paper_id.startswith("demo-"):
        workflow = db.query(models.Workflow).first()
        if workflow: return workflow
        
    workflow = db.query(models.Workflow).filter(models.Workflow.paper_id == paper_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return workflow

@app.get("/api/papers")
def list_papers(db: Session = Depends(get_db)):
    """List all papers in the database."""
    papers = db.query(models.Paper).order_by(models.Paper.created_at.desc()).all()
    return papers

@app.get("/api/papers/{paper_id}")
def get_paper(paper_id: str, db: Session = Depends(get_db)):
    """Get a single paper by ID."""
    if paper_id == "demo-1" or paper_id.startswith("demo-"):
        paper = db.query(models.Paper).first()
        if paper: return paper
        
    paper = db.query(models.Paper).filter(models.Paper.id == paper_id).first()
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
    return paper

@app.delete("/api/papers/{paper_id}")
def delete_paper(paper_id: str, db: Session = Depends(get_db)):
    """Delete a paper by ID."""
    if paper_id == "demo-1" or paper_id.startswith("demo-"):
        raise HTTPException(status_code=403, detail="Cannot delete demo papers")
        
    paper = db.query(models.Paper).filter(models.Paper.id == paper_id).first()
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
        
    # delete file
    try:
        if paper.file_path and os.path.exists(paper.file_path):
            os.remove(paper.file_path)
    except Exception as e:
        print(f"Failed to delete file {paper.file_path}: {e}")
        
    # delete workflow and paper
    workflow = db.query(models.Workflow).filter(models.Workflow.paper_id == paper_id).first()
    if workflow:
        db.delete(workflow)
    db.delete(paper)
    db.commit()
    
    return {"message": "Paper deleted successfully"}

@app.api_route("/api/query", methods=["GET", "POST"])
def query_paper(paper_id: str, query: str, agent_type: str = "router", top_k: int = 5, db: Session = Depends(get_db)):
    """
    RAG endpoint. Retrieves chunks and processes with LangChain agent router.
    """
    try:
        # 1. Strict paper-local retrieval first (avoid cross-paper noise during demo)
        paper_local_chunks = _fallback_chunks_from_db(db, paper_id, top_k=80)
        context_chunks = _rank_chunks_by_query(paper_local_chunks, query, top_k=top_k)

        # 2. Vector store fallback only if local extraction is empty
        if not context_chunks:
            context_chunks = vector_store.retrieve_similar_chunks(query, paper_id, top_k)
        
        # 3. Process with selected agent
        try:
            result = agent.route_to_agent(agent_type, query, context_chunks)
            return result
        except Exception as e:
            print(f"Error querying paper: {e}")
            snippet = context_chunks[0][:800] if context_chunks else "No extractable text found."
            return {
                "response": f"Fast fallback response from paper context:\n\n{snippet}",
                "citations": context_chunks[:1],
                "validation_score": 0.0,
                "agent_used": agent_type,
                "error": str(e),
            }
    except Exception as e:
        print(f"Error querying paper: {e}")
        raise HTTPException(status_code=500, detail="Error during AI query generation")

@app.post("/api/compare")
def compare_papers(request: CompareRequest, db: Session = Depends(get_db)):
    """
    Generates a structured comparison of multiple papers using RAG + the summarizer agent
    for each aspect (Objective, Dataset, Method, Results, Limitations).
    """
    try:
        aspects = ["Objective", "Dataset", "Method", "Key Results", "Limitations"]
        comparison: dict[str, dict[str, str]] = {aspect: {} for aspect in aspects}
        paper_titles: dict[str, str] = {}

        for paper_id in request.paper_ids:
            paper = db.query(models.Paper).filter(models.Paper.id == paper_id).first()
            paper_titles[paper_id] = paper.title if paper and paper.title else paper_id

            for aspect in aspects:
                try:
                    chunks = vector_store.retrieve_similar_chunks(
                        f"What is the {aspect.lower()} of this paper?", paper_id, top_k=3
                    )
                    if not chunks:
                        chunks = _fallback_chunks_from_db(db, paper_id, top_k=3)
                    result = agent.route_to_agent(
                        "summarizer",
                        f"In 1-2 concise sentences, describe the {aspect.lower()} of this paper.",
                        chunks,
                    )
                    comparison[aspect][paper_id] = result.get("response", "N/A")
                except Exception:
                    comparison[aspect][paper_id] = "Unable to extract"

        return {
            "aspects": aspects,
            "paper_ids": request.paper_ids,
            "paper_titles": paper_titles,
            "comparison": comparison,
        }
    except Exception as e:
        print(f"Error comparing papers: {e}")
        raise HTTPException(status_code=500, detail="Error generating comparison")
        
@app.post("/api/lit-review")
def generate_lit_review(request: LitReviewRequest):
    """
    Generates a synthesized literature review paragraph from multiple papers.
    """
    try:
        # Collect general context chunks from all requested books against the topic
        all_context = []
        for paper_id in request.paper_ids:
            chunks = vector_store.retrieve_similar_chunks(request.topic, paper_id, top_k=2)
            all_context.extend(chunks)
            
        result = agent.route_to_agent("router", f"Write a literature review synthesizing these sources regarding: {request.topic}", all_context)
        return {
            "review": result["response"],
            "citations": result["citations"]
        }
    except Exception as e:
        print(f"Error generating lit review: {e}")
        raise HTTPException(status_code=500, detail="Error generating literature review")

@app.post("/api/gap-find")
def gap_find(request: GapFindRequest, db: Session = Depends(get_db)):
    """
    Identifies 3 to 5 open research gaps from a specific paper.
    """
    try:
        # Retrieve high level chunks to find gaps. For a real hackathon, we would run it against the full paper or conclusion chunks.
        chunks = vector_store.retrieve_similar_chunks("future work conclusion limitations", request.paper_id, top_k=5)
        if not chunks:
            chunks = _fallback_chunks_from_db(db, request.paper_id, top_k=5)
        gaps = agent.analyze_research_gaps(chunks)
        return {"gaps": gaps}
    except Exception as e:
        print(f"Error finding gaps: {e}")
        raise HTTPException(status_code=500, detail="Error generating research gaps")

@app.post("/api/validate")
def validate_claim(request: ValidateRequest, db: Session = Depends(get_db)):
    """
    Validates a specific claim against a target paper's text.
    """
    try:
        # 1. Retrieve most relevant chunks from Pinecone
        chunks = vector_store.retrieve_similar_chunks(request.claim, request.paper_id, top_k=3)
        if not chunks:
            chunks = _fallback_chunks_from_db(db, request.paper_id, top_k=3)
        
        # 2. Process with fact_checker LLM
        result = agent.route_to_agent("fact_checker", request.claim, chunks)
        
        return result
    except Exception as e:
        print(f"Error validating claim: {e}")
        raise HTTPException(status_code=500, detail="Error validating claim")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
