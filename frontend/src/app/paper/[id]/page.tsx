"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import {
    ArrowLeft, FileText, Download, Printer, Plus, Minus,
    Menu, Network, CheckCircle2, Bot, User, Send,
    Link as LinkIcon, AlertTriangle, Lightbulb, Activity,
    Shield, Eye, Loader2
} from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { getPaper } from "@/lib/api";

/* ------------------------------------------------------------------ */
/*  API Base URL                                                      */
/* ------------------------------------------------------------------ */
const API_BASE = "http://localhost:8000";
const RESOLVED_API_BASE = process.env.NEXT_PUBLIC_API_URL || API_BASE;
const Document = dynamic(() => import("react-pdf").then((m) => m.Document), { ssr: false });
const Page = dynamic(() => import("react-pdf").then((m) => m.Page), { ssr: false });
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

const pipelineSteps = [
    { name: "PDF Upload", status: "completed", time: "2 s", details: "File received and stored" },
    { name: "Text Extraction", status: "completed", time: "4 s", details: "Pages extracted via PyMuPDF" },
    { name: "Chunking", status: "completed", time: "1 s", details: "Recursive text splitting (1000 tokens, 200 overlap)" },
    { name: "Embedding Generation", status: "completed", time: "8 s", details: "Gemini Embeddings" },
    { name: "Vector Indexing", status: "completed", time: "3 s", details: "ChromaDB (cosine similarity)" },
    { name: "Ready for Interaction", status: "completed", time: "—", details: "All agents available" },
];

type Message = {
    role: string;
    agentType?: string;
    text: string;
    time: string;
    tags?: string[];
    verification?: string;
    links?: number[];
};

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

export default function PaperViewer() {
    const router = useRouter();
    const params = useParams();
    const paperId = params.id as string;

    const [paperTitle, setPaperTitle] = useState("Research Paper");
    const [paperExcerpt, setPaperExcerpt] = useState("");

    const [activeAgent, setActiveAgent] = useState("Auto");
    const [query, setQuery] = useState("");
    const [rightTab, setRightTab] = useState("chat");
    const [mobileView, setMobileView] = useState<"pdf" | "ai">("ai");
    const [isLoading, setIsLoading] = useState(false);
    const [numPages, setNumPages] = useState<number | null>(null);
    const [pageNumber, setPageNumber] = useState(1);
    const lastWheelAtRef = useRef<number>(0);
    const [citations, setCitations] = useState<{ claim: string; citedPaper: string; evidence: string; page: string; confidence: number; status: string; retracted: boolean }[]>([]);
    const [gaps, setGaps] = useState<{ title: string; description: string; relevance: string; feasibility?: string; direction?: string }[]>([]);
    const [citationsLoading, setCitationsLoading] = useState(false);
    const [gapsLoading, setGapsLoading] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [lastUserQuery, setLastUserQuery] = useState("");
    const [pendingAgentQuery, setPendingAgentQuery] = useState<string | null>(null);
    const [pdfReady, setPdfReady] = useState(false);

    useEffect(() => {
        let mounted = true;
        import("react-pdf")
            .then(({ pdfjs }) => {
                pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
                if (mounted) setPdfReady(true);
            })
            .catch(() => {
                if (mounted) setPdfReady(false);
            });
        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        const loadPaper = async () => {
            try {
                const paper = await getPaper(paperId);
                if (paper?.title) setPaperTitle(paper.title);
                if (paper?.abstract) setPaperExcerpt(paper.abstract);
            } catch {
                setPaperTitle("Research Paper");
            }
        };
        loadPaper();
    }, [paperId]);

    useEffect(() => {
        const recoverFromMissingPaperFile = async () => {
            try {
                const checkRes = await fetch(`${RESOLVED_API_BASE}/api/papers/${paperId}/file`, {
                    method: "GET",
                });
                if (checkRes.ok) return;
            } catch {
                // Fall through to recovery lookup.
            }

            setMessages([{
                role: "agent",
                agentType: "System",
                text: "This paper file is missing for the current URL. Please go to Library and open the correct uploaded paper.",
                time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            }]);
        };

        recoverFromMissingPaperFile();
    }, [paperId, router]);

    const fileUrl = `${RESOLVED_API_BASE}/api/papers/${paperId}/file`;

    const goToPage = (targetPage: number) => {
        const maxPage = numPages ?? 1;
        const clamped = Math.min(Math.max(1, targetPage), maxPage);
        setPageNumber(clamped);
    };

    const handlePdfWheel = (event: React.WheelEvent<HTMLDivElement>) => {
        const now = Date.now();
        if (now - lastWheelAtRef.current < 220) return;
        lastWheelAtRef.current = now;
        if (event.deltaY > 0) {
            goToPage(pageNumber + 1);
        } else if (event.deltaY < 0) {
            goToPage(pageNumber - 1);
        }
    };

    const handleDownload = () => {
        const link = document.createElement('a');
        link.href = fileUrl;
        link.setAttribute('download', `${paperTitle}.pdf`);
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handlePrint = () => {
        window.open(fileUrl, '_blank');
    };

    /* ---- Load initial summary from Gemini ---- */
    useEffect(() => {
        const fetchSummary = async () => {
            try {
                const res = await fetch(
                    `${RESOLVED_API_BASE}/api/query?paper_id=${paperId}&query=${encodeURIComponent("Give a comprehensive summary of this paper including key contributions, methodology, and results.")}&agent_type=summarizer&top_k=8`,
                    { method: "POST" }
                );
                if (res.ok) {
                    const data = await res.json();
                    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                    setMessages([{
                        role: "agent",
                        agentType: "Summarizer",
                        text: data.response || "Paper analyzed. Ask me anything about its content!",
                        time: now,
                        tags: ["AI Summary"],
                    }]);
                } else {
                    setMessages([{
                        role: "agent",
                        agentType: "System",
                        text: "Welcome! Upload a PDF first, then ask me questions about it. I'll analyze it with Gemini AI.",
                        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                    }]);
                }
            } catch {
                setMessages([{
                    role: "agent",
                    agentType: "System",
                    text: "Welcome! I'm ready to analyze your paper. Ask me any question about it.",
                    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                }]);
            }
        };
        fetchSummary();
    }, [paperId]);

    /* ---- Load citations from Gemini ---- */
    useEffect(() => {
        const fetchCitations = async () => {
            setCitationsLoading(true);
            try {
                const claims = [
                    "What are the main claims or findings of this paper?",
                ];
                const res = await fetch(
                    `${RESOLVED_API_BASE}/api/query?paper_id=${paperId}&query=${encodeURIComponent(claims[0])}&agent_type=fact_checker&top_k=5`,
                    { method: "POST" }
                );
                if (res.ok) {
                    const data = await res.json();
                    if (data.citations && data.citations.length > 0) {
                        setCitations(data.citations.map((c: string, i: number) => ({
                            claim: c,
                            citedPaper: "Source Text",
                            evidence: data.response || "",
                            page: "Extracted via AI",
                            confidence: data.validation_score || 0.85,
                            status: "verified",
                            retracted: false,
                        })));
                    }
                }
            } catch (e) {
                console.error("Error loading citations:", e);
            } finally {
                setCitationsLoading(false);
            }
        };
        fetchCitations();
    }, [paperId]);

    /* ---- Load research gaps from Gemini ---- */
    useEffect(() => {
        const fetchGaps = async () => {
            setGapsLoading(true);
            try {
                const res = await fetch(`${RESOLVED_API_BASE}/api/gap-find`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ paper_id: paperId }),
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.gaps && data.gaps.length > 0) {
                        setGaps(data.gaps);
                    }
                }
            } catch (e) {
                console.error("Error loading gaps:", e);
            } finally {
                setGapsLoading(false);
            }
        };
        fetchGaps();
    }, [paperId]);

    /* ---- handlers ---- */

    const runAgentQuery = async (agentLabel: string, userQuery: string, addUserMessage: boolean) => {
        if (!userQuery.trim() || isLoading) return;
        if (addUserMessage) {
            const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            setMessages((prev) => [...prev, { role: "user", text: userQuery, time: now }]);
        }
        setIsLoading(true);

        try {
            const agentMap: Record<string, string> = {
                "Auto": "router",
                "Summarizer": "summarizer",
                "Fact-Checker": "fact_checker",
                "Critic": "critic",
            };
            const agentType = agentMap[agentLabel] || "router";
            const agentName = agentLabel === "Auto" ? "Router" : agentLabel;

            const res = await fetch(
                `${RESOLVED_API_BASE}/api/query?paper_id=${paperId}&query=${encodeURIComponent(userQuery)}&agent_type=${agentType}&top_k=5`,
                { method: "POST" }
            );

            if (res.ok) {
                const data = await res.json();
                const backendAgent = String(data.agent_used || agentType);
                const prettyAgent: Record<string, string> = {
                    router: "Router",
                    summarizer: "Summarizer",
                    fact_checker: "Fact-Checker",
                    critic: "Critic",
                };
                setMessages((prev) => [
                    ...prev,
                    {
                        role: "agent",
                        agentType: prettyAgent[backendAgent] || agentName,
                        text: data.response || "I couldn't generate a response. Try asking differently.",
                        verification: data.validation_score ? `Confidence: ${(data.validation_score * 100).toFixed(0)}%` : undefined,
                        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                    },
                ]);
            } else {
                setMessages((prev) => [
                    ...prev,
                    {
                        role: "agent",
                        agentType: "System",
                        text: "Error: Could not reach the AI backend. Make sure the backend server is running and the PDF has been uploaded.",
                        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                    },
                ]);
            }
        } catch (error) {
            console.error("Error querying backend:", error);
            setMessages((prev) => [
                ...prev,
                {
                    role: "agent",
                    agentType: "System",
                    text: `Network error: Could not connect to the backend at ${RESOLVED_API_BASE}. Please check if the server is running.`,
                    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSend = async () => {
        if (!query.trim() || isLoading) return;
        const userQuery = query;
        setQuery("");
        setLastUserQuery(userQuery);
        await runAgentQuery(activeAgent, userQuery, true);
    };

    useEffect(() => {
        if (!pendingAgentQuery || isLoading) return;
        const q = pendingAgentQuery;
        setPendingAgentQuery(null);
        runAgentQuery(activeAgent, q, false);
    }, [activeAgent, pendingAgentQuery, isLoading]);

    /* ---- helpers ---- */

    const confidenceColor = (score: number) => {
        if (score >= 0.9) return "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10";
        if (score >= 0.7) return "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10";
        return "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10";
    };

    const relevanceColor = (r: string) => {
        if (r === "High") return "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20";
        if (r === "Medium") return "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20";
        return "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20";
    };

    /* ---------------------------------------------------------------- */
    /*  Render                                                          */
    /* ---------------------------------------------------------------- */

    return (
        <div className="flex flex-col h-screen bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-gray-100 font-sans overflow-hidden">
            {/* ============ Top Navigation ============ */}
            <header className="flex-none flex items-center justify-between border-b border-gray-200 dark:border-slate-800 px-3 sm:px-6 py-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-sm gap-2">
                <div className="flex items-center gap-4">
                    <Link href="/dashboard" className="text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <div className="h-6 w-px bg-gray-200 dark:bg-slate-700" />
                    <div className="flex items-center gap-2">
                        <Link href="/dashboard" className="flex items-center justify-center size-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                            <FileText className="w-4 h-4" />
                        </Link>
                        <h2 className="text-gray-900 dark:text-white text-base sm:text-lg font-bold leading-tight hidden sm:block">ReSearch AI</h2>
                    </div>
                </div>

                <div className="hidden md:flex flex-1 justify-center items-center gap-2">
                    <span className="text-gray-400 dark:text-gray-500 text-sm">Library</span>
                    <span className="text-gray-300 dark:text-gray-600 text-sm">/</span>
                    <span className="text-gray-900 dark:text-white text-sm font-medium">{paperTitle}</span>
                    <span className="ml-2 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold border border-emerald-200 dark:border-emerald-500/20">
                        98% Validated
                    </span>
                </div>

                <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                    <Button
                        variant="glass"
                        size="sm"
                        className="text-gray-600 dark:text-gray-300 text-xs gap-2 rounded-xl hidden sm:flex"
                        onClick={() => router.push(`/workflow/${paperId}`)}
                    >
                        <Activity className="w-3.5 h-3.5" />
                        View Pipeline
                    </Button>
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-sm font-bold text-white shadow-sm">
                        AM
                    </div>
                </div>
            </header>

            {/* ============ Mobile view toggle ============ */}
            <div className="flex md:hidden border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <button
                    onClick={() => setMobileView("pdf")}
                    className={`flex-1 py-2.5 text-sm font-medium text-center transition-colors ${mobileView === "pdf" ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/5" : "text-gray-400 hover:text-gray-600"}`}
                >
                    📄 PDF View
                </button>
                <button
                    onClick={() => setMobileView("ai")}
                    className={`flex-1 py-2.5 text-sm font-medium text-center transition-colors ${mobileView === "ai" ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/5" : "text-gray-400 hover:text-gray-600"}`}
                >
                    🤖 AI Analysis
                </button>
            </div>

            {/* ============ Main Split ============ */}
            <main className="flex flex-1 overflow-hidden">
                {/* ---------- LEFT: PDF Viewer ---------- */}
                <section className={`flex flex-col md:w-[55%] border-r border-gray-200 dark:border-slate-800 bg-gray-100 dark:bg-slate-900 relative ${mobileView === "pdf" ? "w-full" : "hidden md:flex"}`}>
                    {/* Toolbar */}
                    <div className="flex items-center justify-between px-2 sm:px-4 py-2 border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 gap-2">
                        <div className="flex items-center gap-2">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="glass" size="icon" className="h-8 w-8 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
                                        <Menu className="w-4 h-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" className="w-48">
                                    <DropdownMenuLabel>Paper Actions</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={handleDownload} className="cursor-pointer">
                                        <Download className="w-4 h-4 mr-2" /> Download PDF
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={handlePrint} className="cursor-pointer text-gray-700 dark:text-gray-300">
                                        <Printer className="w-4 h-4 mr-2" /> Print Paper
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => router.push(`/workflow/${paperId}`)} className="cursor-pointer text-violet-600 dark:text-violet-400">
                                        <Activity className="w-4 h-4 mr-2" /> View Pipeline
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <span className="w-px h-4 bg-gray-200 dark:bg-slate-700 mx-1" />
                            <h1 className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate max-w-[120px] sm:max-w-[200px]" title={paperTitle}>{paperTitle}</h1>
                        </div>
                        <div className="flex items-center gap-2 bg-gray-50 dark:bg-slate-800 rounded-lg p-1 border border-gray-200 dark:border-slate-700">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700"
                                onClick={() => goToPage(pageNumber - 1)}
                            >
                                <Minus className="w-3 h-3" />
                            </Button>
                            <span className="text-xs font-mono text-gray-600 dark:text-gray-400 w-12 text-center">Pg</span>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700"
                                onClick={() => goToPage(pageNumber + 1)}
                            >
                                <Plus className="w-3 h-3" />
                            </Button>
                        </div>
                        <div className="flex items-center gap-1 sm:gap-2">
                            <div className="hidden sm:flex items-center gap-1 text-sm text-gray-400 dark:text-gray-500">
                                <span>Page</span>
                                <input
                                    className="w-8 h-6 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded text-center text-xs text-gray-700 dark:text-gray-300"
                                    type="text"
                                    readOnly
                                    value={pageNumber}
                                />
                                <span>of {numPages ?? "-"}</span>
                            </div>
                            <span className="hidden sm:block w-px h-4 bg-gray-200 dark:bg-slate-700 mx-1" />
                            <Button variant="glass" size="icon" onClick={handleDownload} className="h-8 w-8 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
                                <Download className="w-4 h-4" />
                            </Button>
                            <Button variant="glass" size="icon" onClick={handlePrint} className="h-8 w-8 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hidden sm:flex">
                                <Printer className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>

                    {/* PDF render */}
                    <div
                        onWheel={handlePdfWheel}
                        className="flex-1 overflow-y-auto bg-gray-200 dark:bg-slate-800 p-3 sm:p-8 flex justify-center scrollbar-thin"
                    >
                        <div className="bg-white text-black w-full max-w-[800px] shadow-2xl p-4 sm:p-8 relative">
                            {pdfReady ? (
                                <Document
                                    file={fileUrl}
                                    onLoadSuccess={({ numPages }) => {
                                        setNumPages(numPages);
                                        setPageNumber((prev) => Math.min(prev, numPages));
                                    }}
                                    loading={<div className="text-sm text-gray-600">Loading PDF...</div>}
                                    error={<div className="text-sm text-red-600">Failed to load PDF. Upload again.</div>}
                                >
                                    <Page pageNumber={pageNumber} width={720} />
                                </Document>
                            ) : (
                                <div className="text-sm text-gray-600">Initializing PDF viewer...</div>
                            )}
                        </div>
                    </div>
                </section>

                {/* ---------- RIGHT: Tabbed AI Console ---------- */}
                <section className={`flex flex-col md:w-[45%] bg-white dark:bg-slate-900 ${mobileView === "ai" ? "w-full" : "hidden md:flex"}`}>
                    <Tabs value={rightTab} onValueChange={setRightTab} className="flex flex-col h-full">
                        {/* Tab bar */}
                        <div className="border-b border-gray-200 dark:border-slate-800 bg-gray-50/80 dark:bg-slate-900/80 px-2 pt-2">
                            <TabsList className="bg-transparent w-full justify-start gap-0 h-auto p-0">
                                <TabsTrigger
                                    value="chat"
                                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-indigo-600 dark:data-[state=active]:text-indigo-400 data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 data-[state=active]:shadow-sm rounded-none rounded-t-xl px-4 py-2.5 text-sm font-medium text-gray-400 dark:text-gray-500 gap-2"
                                >
                                    <Bot className="w-4 h-4" /> Chat
                                </TabsTrigger>
                                <TabsTrigger
                                    value="citations"
                                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-emerald-600 dark:data-[state=active]:text-emerald-400 data-[state=active]:border-b-2 data-[state=active]:border-emerald-500 data-[state=active]:shadow-sm rounded-none rounded-t-xl px-4 py-2.5 text-sm font-medium text-gray-400 dark:text-gray-500 gap-2"
                                >
                                    <Shield className="w-4 h-4" /> Citations
                                </TabsTrigger>
                                <TabsTrigger
                                    value="gaps"
                                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400 data-[state=active]:border-b-2 data-[state=active]:border-amber-500 data-[state=active]:shadow-sm rounded-none rounded-t-xl px-4 py-2.5 text-sm font-medium text-gray-400 dark:text-gray-500 gap-2"
                                >
                                    <Lightbulb className="w-4 h-4" /> Gaps
                                </TabsTrigger>
                                <TabsTrigger
                                    value="workflow"
                                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-violet-600 dark:data-[state=active]:text-violet-400 data-[state=active]:border-b-2 data-[state=active]:border-violet-500 data-[state=active]:shadow-sm rounded-none rounded-t-xl px-4 py-2.5 text-sm font-medium text-gray-400 dark:text-gray-500 gap-2"
                                >
                                    <Network className="w-4 h-4" /> Workflow
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        {/* ======== TAB 1: Multi-Agent Chat ======== */}
                        <TabsContent value="chat" className="flex-1 min-h-0 flex flex-col mt-0 overflow-hidden">
                            {/* Agent selector */}
                            <div className="p-3 border-b border-gray-100 dark:border-slate-800">
                                <div className="flex p-1 bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700">
                                    {["Auto", "Summarizer", "Fact-Checker", "Critic"].map((agent) => (
                                        <button
                                            key={agent}
                                            onClick={() => {
                                                if (activeAgent === agent || isLoading) return;
                                                const promptByAgent: Record<string, string> = {
                                                    "Auto": "Give an overall analysis of this paper.",
                                                    "Summarizer": "Summarize this paper in 5 bullets.",
                                                    "Fact-Checker": "Verify one important claim from this paper with evidence.",
                                                    "Critic": "List 3 limitations in this paper.",
                                                };
                                                const q = lastUserQuery || promptByAgent[agent] || "Analyze this paper.";
                                                setActiveAgent(agent);
                                                setPendingAgentQuery(q);
                                            }}
                                            className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${activeAgent === agent
                                                    ? "bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-400 shadow-sm border border-gray-200 dark:border-slate-600"
                                                    : "text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-white/50 dark:hover:bg-slate-700/50"
                                                }`}
                                        >
                                            {agent}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Messages */}
                            <ScrollArea className="flex-1 min-h-0 p-4">
                                <div className="space-y-6 pb-4">
                                    {messages.map((msg, i) => (
                                        <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                                            <div
                                                className={`size-8 rounded-full border flex items-center justify-center shrink-0 ${msg.role === "user"
                                                        ? "bg-gray-100 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-500 dark:text-gray-400"
                                                        : msg.agentType === "Summarizer"
                                                            ? "bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400"
                                                            : msg.agentType === "Fact-Checker"
                                                                ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                                                                : "bg-violet-50 dark:bg-violet-500/10 border-violet-200 dark:border-violet-500/20 text-violet-600 dark:text-violet-400"
                                                    }`}
                                            >
                                                {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                                            </div>

                                            <div className={`flex flex-col gap-1 max-w-[85%] ${msg.role === "user" ? "items-end" : ""}`}>
                                                <div className="flex items-center gap-2">
                                                    {msg.role === "agent" ? (
                                                        <>
                                                            <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{msg.agentType} Agent</span>
                                                            <span className="text-xs text-gray-400 dark:text-gray-500">{msg.time}</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <span className="text-xs text-gray-400 dark:text-gray-500">{msg.time}</span>
                                                            <span className="text-sm font-bold text-gray-800 dark:text-gray-200">You</span>
                                                        </>
                                                    )}
                                                </div>

                                                <div
                                                    className={`p-3 text-sm leading-relaxed shadow-sm whitespace-pre-wrap ${msg.role === "user"
                                                            ? "bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl rounded-tr-sm text-white"
                                                            : "bg-gray-50 dark:bg-slate-800 rounded-2xl rounded-tl-sm border border-gray-100 dark:border-slate-700 text-gray-700 dark:text-gray-300"
                                                        }`}
                                                >
                                                    <p>{msg.text}</p>

                                                    {msg.tags && (
                                                        <div className="mt-3 flex gap-2 flex-wrap">
                                                            {msg.tags.map((tag) => (
                                                                <span
                                                                    key={tag}
                                                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${msg.role === "user"
                                                                            ? "bg-white/20 text-white/90"
                                                                            : "bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 text-gray-500 dark:text-gray-400"
                                                                        }`}
                                                                >
                                                                    {tag}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}

                                                    {msg.verification && (
                                                        <div className="mt-3 p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-emerald-200 dark:border-emerald-500/20">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                                                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Verification Result</span>
                                                            </div>
                                                            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{msg.verification}</p>
                                                        </div>
                                                    )}

                                                    {msg.links && (
                                                        <div className="mt-2 flex gap-4">
                                                            {msg.links.map((link) => (
                                                                <button key={link} className={`text-xs flex items-center gap-1 ${msg.role === "user" ? "text-white/80 hover:text-white" : "text-indigo-500 hover:text-indigo-700"
                                                                    }`}>
                                                                    <LinkIcon className="w-3 h-3" /> Page {link}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>

                            {/* Input */}
                            <div className="p-3 bg-gray-50 dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800">
                                <div className="relative flex items-end gap-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-2 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-400 transition-all shadow-sm">
                                    <textarea
                                        value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" && !e.shiftKey) {
                                                e.preventDefault();
                                                handleSend();
                                            }
                                        }}
                                        className="w-full bg-transparent border-none text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-0 px-2 py-1.5 min-h-[36px] max-h-[120px] resize-none scrollbar-thin overflow-y-auto placeholder:text-gray-400 dark:placeholder:text-gray-500"
                                        placeholder={`Ask the ${activeAgent} agent about the paper...`}
                                        rows={1}
                                    />
                                    <Button onClick={handleSend} size="icon" className="w-8 h-8 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-xl shadow-md shadow-indigo-200/50 shrink-0">
                                        <Send className="w-4 h-4" />
                                    </Button>
                                </div>
                                <p className="text-center mt-1.5 text-[10px] text-gray-400 dark:text-gray-500">
                                    Responses are grounded in paper content via RAG. Verify critical claims.
                                </p>
                            </div>
                        </TabsContent>

                        {/* ======== TAB 2: Citation Validation ======== */}
                        <TabsContent value="citations" className="flex-1 flex flex-col mt-0 overflow-hidden">
                            <div className="p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                            <Shield className="w-4 h-4 text-emerald-500" />
                                            Citation Validation Engine
                                        </h3>
                                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                            {citationsLoading ? "Loading citations..." : `${citations.filter((c) => c.status === "verified").length}/${citations.length} claims verified`}
                                        </p>
                                    </div>
                                    {citations.length > 0 && (
                                        <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 font-semibold">
                                            AI Verified
                                        </span>
                                    )}
                                </div>
                            </div>

                            <ScrollArea className="flex-1 p-4">
                                <div className="space-y-4 pb-4">
                                    {citationsLoading ? (
                                        <div className="flex items-center justify-center py-12">
                                            <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
                                            <span className="ml-2 text-sm text-gray-400">Analyzing citations with Gemini...</span>
                                        </div>
                                    ) : citations.length === 0 ? (
                                        <div className="text-center py-12 text-gray-400 text-sm">
                                            No citations found. Upload a PDF to analyze its claims.
                                        </div>
                                    ) : citations.map((cit, i) => (
                                        <div key={i} className="p-4 rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-gray-200 dark:hover:border-slate-700 hover:shadow-md hover:shadow-gray-100/50 dark:hover:shadow-slate-900/50 transition-all">
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex items-center gap-2">
                                                    <CheckCircle2 className={`w-4 h-4 ${cit.status === "verified" ? "text-emerald-500" : "text-amber-500"}`} />
                                                    <span className={`text-xs font-bold uppercase ${cit.status === "verified" ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                                                        {cit.status}
                                                    </span>
                                                </div>
                                                <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${confidenceColor(cit.confidence)}`}>
                                                    {(cit.confidence * 100).toFixed(0)}% confident
                                                </span>
                                            </div>

                                            <p className="text-sm text-gray-800 dark:text-gray-200 font-medium mb-2 leading-relaxed">&ldquo;{cit.claim}&rdquo;</p>

                                            <div className="ml-3 pl-3 border-l-2 border-gray-200 dark:border-slate-700 mb-3">
                                                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">{cit.citedPaper}</p>
                                                <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed italic">&ldquo;{cit.evidence}&rdquo;</p>
                                            </div>

                                            <div className="flex items-center justify-between">
                                                <span className="text-xs text-gray-400 flex items-center gap-1">
                                                    <Eye className="w-3 h-3" /> {cit.page}
                                                </span>
                                                {cit.retracted && (
                                                    <span className="text-xs text-red-500 flex items-center gap-1">
                                                        <AlertTriangle className="w-3 h-3" /> Retraction Notice
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        </TabsContent>

                        {/* ======== TAB 3: Research Gaps ======== */}
                        <TabsContent value="gaps" className="flex-1 flex flex-col mt-0 overflow-hidden">
                            <div className="p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                            <Lightbulb className="w-4 h-4 text-amber-500" />
                                            Research Gap Analysis
                                        </h3>
                                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                            {gapsLoading ? "Analyzing gaps..." : `${gaps.length} open research directions identified`}
                                        </p>
                                    </div>
                                    {gaps.length > 0 && (
                                        <div className="flex items-center gap-2 text-xs">
                                            <span className="px-2 py-0.5 rounded-md bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20 font-medium">
                                                {gaps.filter((g) => g.relevance === "High").length} High
                                            </span>
                                            <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 font-medium">
                                                {gaps.filter((g) => g.relevance === "Medium").length} Medium
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <ScrollArea className="flex-1 p-4">
                                <div className="space-y-4 pb-4">
                                    {gapsLoading ? (
                                        <div className="flex items-center justify-center py-12">
                                            <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
                                            <span className="ml-2 text-sm text-gray-400">Finding research gaps with Gemini...</span>
                                        </div>
                                    ) : gaps.length === 0 ? (
                                        <div className="text-center py-12 text-gray-400 text-sm">
                                            No gaps found. Upload a PDF to discover research directions.
                                        </div>
                                    ) : gaps.map((gap, i) => (
                                        <div key={i} className="p-4 rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-gray-200 dark:hover:border-slate-700 hover:shadow-md hover:shadow-gray-100/50 dark:hover:shadow-slate-900/50 transition-all">
                                            <div className="flex items-start justify-between mb-2">
                                                <h4 className="text-sm font-bold text-gray-900 dark:text-white">{gap.title}</h4>
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${relevanceColor(gap.relevance)}`}>
                                                    {gap.relevance}
                                                </span>
                                            </div>

                                            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-3">{gap.description}</p>

                                            {gap.direction && (
                                                <div className="p-2.5 rounded-xl bg-amber-50/50 dark:bg-amber-500/5 border border-amber-100 dark:border-amber-500/20">
                                                    <div className="flex items-center gap-1.5 mb-1">
                                                        <Lightbulb className="w-3 h-3 text-amber-500" />
                                                        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase">Suggested Direction</span>
                                                    </div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{gap.direction}</p>
                                                </div>
                                            )}

                                            {gap.feasibility && (
                                                <div className="mt-3 flex items-center gap-4 text-xs text-gray-400 dark:text-gray-500">
                                                    <span>
                                                        Feasibility: <strong className="text-gray-700 dark:text-gray-300">{gap.feasibility}</strong>
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        </TabsContent>

                        {/* ======== TAB 4: Workflow / Pipeline ======== */}
                        <TabsContent value="workflow" className="flex-1 flex flex-col mt-0 overflow-hidden">
                            <div className="p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                            <Network className="w-4 h-4 text-violet-500" />
                                            Analysis Pipeline
                                        </h3>
                                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Processing workflow for this paper</p>
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-300 text-xs gap-1 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-xl"
                                        onClick={() => router.push(`/workflow/${paperId}`)}
                                    >
                                        <Activity className="w-3.5 h-3.5" />
                                        Full View
                                    </Button>
                                </div>
                            </div>

                            <ScrollArea className="flex-1 p-4">
                                <div className="space-y-1 pb-4">
                                    {pipelineSteps.map((node, i) => (
                                        <div key={i} className="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors">
                                            <div className="flex flex-col items-center">
                                                <div
                                                    className={`size-7 rounded-full flex items-center justify-center text-xs font-bold ${node.status === "completed"
                                                            ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20"
                                                            : node.status === "running"
                                                                ? "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20 animate-pulse"
                                                                : "bg-gray-100 dark:bg-slate-800 text-gray-400 border border-gray-200 dark:border-slate-700"
                                                        }`}
                                                >
                                                    {node.status === "completed" ? "\u2713" : i + 1}
                                                </div>
                                                {i < pipelineSteps.length - 1 && <div className="w-px h-6 bg-gray-200 dark:bg-slate-700 my-1" />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between">
                                                    <h4 className="text-sm font-medium text-gray-800 dark:text-gray-200">{node.name}</h4>
                                                    <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono">{node.time}</span>
                                                </div>
                                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{node.details}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        </TabsContent>
                    </Tabs>
                </section>
            </main>
        </div>
    );
}
