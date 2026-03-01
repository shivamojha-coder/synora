const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface Paper {
  id: string;
  title: string;
  authors: string[] | null;
  abstract: string | null;
  status: string;
  created_at: string;
}

export interface Workflow {
  id: string;
  paper_id: string;
  name: string;
  dag_data: {
    nodes: Array<{
      id: string;
      type: string;
      position: { x: number; y: number };
      data: { label: string; status: string };
    }>;
    edges: Array<{
      id: string;
      source: string;
      target: string;
    }>;
  };
  is_template: boolean;
  forked_from: string | null;
  created_at: string;
}

export interface QueryResponse {
  response: string;
  citations: string[];
  validation_score: number;
  agent_used: string;
}

export interface GapItem {
  title: string;
  description: string;
  relevance: "High" | "Medium" | "Low";
}

export interface CompareResponse {
  aspects: string[];
  paper_ids: string[];
  paper_titles: Record<string, string>;
  comparison: Record<string, Record<string, string>>;
}

export interface CitationValidation {
  claim_text: string;
  cited_paper_title: string;
  validation_status: string;
  confidence_score: number;
  evidence_excerpt: string;
  page_reference: string;
  retraction_notice_url: string | null;
}

// Upload a PDF paper
export async function uploadPaper(file: File): Promise<{ paper_id: string; workflow_id: string; message: string }> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE}/api/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) throw new Error(`Upload failed: ${res.statusText}`);
  return res.json();
}

// Get all papers
export async function getPapers(): Promise<Paper[]> {
  const res = await fetch(`${API_BASE}/api/papers`);
  if (!res.ok) throw new Error(`Failed to fetch papers: ${res.statusText}`);
  return res.json();
}

// Get a single paper
export async function getPaper(paperId: string): Promise<Paper> {
  const res = await fetch(`${API_BASE}/api/papers/${paperId}`);
  if (!res.ok) throw new Error(`Failed to fetch paper: ${res.statusText}`);
  return res.json();
}

// Delete a paper
export async function deletePaper(paperId: string): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE}/api/papers/${paperId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(`Failed to delete paper: ${res.statusText}`);
  return res.json();
}

// Get workflow for a paper
export async function getWorkflow(paperId: string): Promise<Workflow> {
  const res = await fetch(`${API_BASE}/api/workflow/${paperId}`);
  if (!res.ok) throw new Error(`Failed to fetch workflow: ${res.statusText}`);
  return res.json();
}

// Query a paper with an agent
export async function queryPaper(
  paperId: string,
  query: string,
  agentType: string = "router",
  topK: number = 5
): Promise<QueryResponse> {
  const params = new URLSearchParams({
    paper_id: paperId,
    query,
    agent_type: agentType,
    top_k: topK.toString(),
  });

  const res = await fetch(`${API_BASE}/api/query?${params}`, {
    method: "POST",
  });

  if (!res.ok) throw new Error(`Query failed: ${res.statusText}`);
  return res.json();
}

// Validate a claim
export async function validateClaim(
  paperId: string,
  claim: string
): Promise<QueryResponse> {
  const res = await fetch(`${API_BASE}/api/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paper_id: paperId, claim }),
  });

  if (!res.ok) throw new Error(`Validation failed: ${res.statusText}`);
  return res.json();
}

// Find research gaps
export async function findGaps(paperId: string): Promise<{ gaps: GapItem[] }> {
  const res = await fetch(`${API_BASE}/api/gap-find`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paper_id: paperId }),
  });

  if (!res.ok) throw new Error(`Gap finding failed: ${res.statusText}`);
  return res.json();
}

// Compare papers
export async function comparePapers(
  paperIds: string[]
): Promise<CompareResponse> {
  const res = await fetch(`${API_BASE}/api/compare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paper_ids: paperIds }),
  });

  if (!res.ok) throw new Error(`Comparison failed: ${res.statusText}`);
  return res.json();
}

// Generate literature review
export async function generateLitReview(
  paperIds: string[],
  topic: string
): Promise<{ review: string; citations: string[] }> {
  const res = await fetch(`${API_BASE}/api/lit-review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paper_ids: paperIds, topic }),
  });

  if (!res.ok) throw new Error(`Lit review failed: ${res.statusText}`);
  return res.json();
}
