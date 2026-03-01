"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Upload, FileText, CheckCircle2, Loader2, AlertCircle,
    Clock, MoreHorizontal, Search, Trash2
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { getPapers, uploadPaper, deletePaper } from "@/lib/api";

function timeAgo(dateStr: string) {
    if (!dateStr) return "Just now";
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    if (isNaN(diffMs)) return "Just now";
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return `${Math.floor(diffDays / 7)}w ago`;
}

type Paper = {
    id: string;
    title: string;
    authors: string[];
    status: string;
    created_at: string;
    tags: string[];
};

export default function Dashboard() {
    const router = useRouter();
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [status, setStatus] = useState<"idle" | "processing" | "success" | "error">("idle");
    const [paperId, setPaperId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [papers, setPapers] = useState<Paper[]>([]);
    const [loadingPapers, setLoadingPapers] = useState(true);

    useEffect(() => {
        fetchPapersList();
    }, []);

    const fetchPapersList = async () => {
        try {
            setLoadingPapers(true);
            const data = await getPapers();
            const normalized = data.map((p) => ({
                id: p.id,
                title: p.title || "Untitled paper",
                authors: p.authors || ["Unknown author"],
                status: p.status || "processing",
                created_at: p.created_at,
                tags: [],
            }));
            setPapers(normalized);
        } catch (err) {
            console.error("Failed to load papers:", err);
        } finally {
            setLoadingPapers(false);
        }
    };

    const handleDelete = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (!confirm("Are you sure you want to delete this paper?")) return;

        try {
            await deletePaper(id);
            await fetchPapersList();
        } catch (err) {
            console.error("Failed to delete paper:", err);
            alert(err instanceof Error ? err.message : "Failed to delete paper.");
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFile(e.target.files[0]);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const droppedFile = e.dataTransfer.files[0];
            if (droppedFile.name.endsWith(".pdf")) {
                setFile(droppedFile);
            }
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        setUploading(true);
        setStatus("processing");

        try {
            const data = await uploadPaper(file);
            setStatus("success");
            setPaperId(data.paper_id);
            // Refresh list so new upload appears in library immediately.
            const allPapers = await getPapers();
            setPapers(allPapers.map((p) => ({
                id: p.id,
                title: p.title || "Untitled paper",
                authors: p.authors || ["Unknown author"],
                status: p.status || "processing",
                created_at: p.created_at,
                tags: [],
            })));
        } catch {
            setStatus("error");
        } finally {
            setUploading(false);
        }
    };

    const filteredPapers = papers.filter((p) =>
        p.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.authors?.some((a) => a.toLowerCase().includes(searchQuery.toLowerCase())) ||
        p.tags?.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <div className="flex-1 overflow-y-auto p-6 lg:p-10 w-full text-gray-900 dark:text-gray-100">
            <Tabs defaultValue="library" className="w-full max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
                    <div>
                        <h2 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white">Research Dashboard</h2>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">Upload new papers or continue analyzing existing ones</p>
                    </div>
                    <TabsList className="bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
                        <TabsTrigger value="library" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-600 data-[state=active]:to-violet-600 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-indigo-200/50 dark:data-[state=active]:shadow-indigo-900/50 rounded-lg">
                            Library
                        </TabsTrigger>
                        <TabsTrigger value="upload" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-600 data-[state=active]:to-violet-600 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-indigo-200/50 dark:data-[state=active]:shadow-indigo-900/50 rounded-lg">
                            Upload
                        </TabsTrigger>
                    </TabsList>
                </div>

                {/* ===== UPLOAD TAB ===== */}
                <TabsContent value="upload" className="space-y-8">
                    <div className="w-full max-w-3xl mx-auto">
                        <div
                            className="relative flex flex-col items-center justify-center w-full h-72 border-2 border-dashed rounded-2xl border-indigo-200 dark:border-indigo-500/30 bg-white/40 dark:bg-indigo-500/5 hover:bg-white/60 dark:hover:bg-indigo-500/10 transition-all group backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={handleDrop}
                        >
                            <input
                                type="file"
                                accept=".pdf"
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                onChange={handleFileChange}
                                disabled={uploading}
                            />
                            <div className="flex flex-col items-center justify-center pt-5 pb-6 gap-3 z-10 pointer-events-none">
                                <div className={`p-4 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 mb-2 transition-transform ${uploading ? 'animate-pulse' : 'group-hover:scale-110'}`}>
                                    {uploading ? <Loader2 className="w-10 h-10 animate-spin" /> : <Upload className="w-10 h-10" />}
                                </div>
                                <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                                    {file ? file.name : "Drop your PDF here"}
                                </p>
                                <p className="text-sm text-gray-400 dark:text-gray-500">
                                    {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "or click to browse files (Max 50MB, PDF only)"}
                                </p>
                            </div>
                            {file && !uploading && status === "idle" && (
                                <Button
                                    onClick={(e) => { e.preventDefault(); handleUpload(); }}
                                    className="glass-btn-primary px-8 py-3 bg-gradient-to-r from-indigo-600/90 to-violet-600/90 hover:from-indigo-700/95 hover:to-violet-700/95 text-white font-bold text-sm rounded-xl transition-all z-20 m-4"
                                >
                                    Start Pipeline
                                </Button>
                            )}
                        </div>

                        {status !== "idle" && (
                            <Card className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border-gray-200/60 dark:border-slate-800/60 text-gray-900 dark:text-gray-100 shadow-lg shadow-gray-100/50 dark:shadow-slate-900/50 overflow-hidden mt-6 rounded-2xl">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between mb-6">
                                        <h3 className="text-xl font-bold flex items-center gap-2 text-gray-900 dark:text-white">
                                            <Loader2 className={`w-5 h-5 text-indigo-500 ${status !== 'success' && status !== 'error' ? 'animate-spin' : 'hidden'}`} />
                                            {status === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : null}
                                            {status === 'error' ? <AlertCircle className="w-5 h-5 text-red-500" /> : null}
                                            Processing Pipeline
                                        </h3>
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${status === 'success' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20' :
                                            status === 'error' ? 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20' :
                                                'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20'
                                            }`}>
                                            {status}
                                        </span>
                                    </div>

                                    {/* Pipeline stages */}
                                    <div className="space-y-3 mb-6">
                                        {[
                                            { label: "AI Parsing & Chunking Document", done: status === 'success' },
                                            { label: "Vectorizing with Gemini AI", done: status === 'success' },
                                            { label: "Preparing Agent Workspace", done: status === 'success' },
                                            { label: "Ready for Interaction", done: status === 'success' },
                                        ].map((stage, i) => (
                                            <div key={i} className="flex items-center gap-3">
                                                <div className={`size-6 rounded-full flex items-center justify-center text-xs font-bold ${stage.done ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-400'
                                                    }`}>
                                                    {stage.done ? '✓' : <Loader2 className="w-3 h-3 animate-spin" />}
                                                </div>
                                                <span className={`text-sm ${stage.done ? 'text-gray-800 dark:text-gray-200 font-medium' : 'text-indigo-500 dark:text-indigo-400 font-medium animate-pulse'}`}>
                                                    {stage.label}
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-2">
                                        <div className={`h-2 rounded-full transition-all duration-1000 ${status === 'processing' ? 'w-full bg-indigo-500 animate-pulse' :
                                            status === 'success' ? 'w-full bg-emerald-500' :
                                                'w-full bg-red-500'
                                            }`}></div>
                                    </div>

                                    {status === "success" && (
                                        <div className="mt-6 flex justify-end">
                                            <Button onClick={() => router.push(`/paper/${paperId}`)} className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold rounded-xl shadow-md shadow-indigo-200/50">
                                                View Analysis & Chat
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </TabsContent>

                {/* ===== LIBRARY TAB ===== */}
                <TabsContent value="library" className="space-y-6">
                    {/* Search & Stats */}
                    <div className="flex items-center gap-4 flex-wrap">
                        <div className="relative flex-1 min-w-[200px] max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <Input
                                placeholder="Search papers, authors, or tags..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10 bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-indigo-500 focus:ring-indigo-500/20 rounded-xl"
                            />
                        </div>
                        <div className="flex items-center gap-6 text-sm text-gray-500 dark:text-gray-400">
                            <span><strong className="text-gray-900 dark:text-white">{papers.length}</strong> papers</span>
                            <span><strong className="text-emerald-600 dark:text-emerald-400">{papers.filter(p => p.status === 'ready').length}</strong> ready</span>
                        </div>
                    </div>

                    {/* Paper Grid */}
                    {loadingPapers ? (
                        <div className="flex flex-col items-center justify-center py-20">
                            <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mb-4" />
                            <p className="text-gray-500">Loading your research library...</p>
                        </div>
                    ) : filteredPapers.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 text-center">
                            <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center text-gray-400 mb-4">
                                <FileText className="w-8 h-8" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">No papers found</h3>
                            <p className="text-sm text-gray-500">Upload a PDF to start your research journey.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                            {filteredPapers.map((paper) => (
                                <motion.div
                                    key={paper.id}
                                    whileHover={{
                                        scale: 1.03,
                                        y: -4,
                                        boxShadow: "0 16px 40px rgba(99, 102, 241, 0.12), inset 0 1px 0 rgba(255,255,255,0.6)",
                                    }}
                                    whileTap={{ scale: 0.98 }}
                                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                                >
                                <Card
                                    className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border-gray-200/60 dark:border-slate-800/60 text-gray-900 dark:text-gray-100 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all cursor-pointer group rounded-2xl"
                                    onClick={() => router.push(`/paper/${paper.id}`)}
                                >
                                    <CardContent className="p-5">
                                        <div className="flex items-start justify-between mb-3">
                                            <div className="flex items-center gap-2">
                                                <div className={`rounded-xl p-2 ${paper.status === 'ready' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                                                    }`}>
                                                    <FileText className="w-5 h-5" />
                                                </div>
                                                <div className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${paper.status === 'ready' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20' : 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20'
                                                    }`}>
                                                    {paper.status}
                                                </div>
                                            </div>
                                            {![
                                                "demo-1",
                                                "89a2b928-d6ae-4d33-a98a-5702793be9ad",
                                                "e708fdc6-fd86-4fb4-9c02-7634fca22143"
                                            ].includes(paper.id) && (
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer transition-all"
                                                        onClick={(e) => handleDelete(e, paper.id)}>
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                )}
                                        </div>

                                        <h4 className="text-[15px] font-medium text-gray-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2 mb-1.5 min-h-[2.5rem] leading-snug tracking-tight">
                                            {paper.title}
                                        </h4>
                                        <p className="text-xs text-gray-500 dark:text-slate-400 mb-4 line-clamp-1">{paper.authors.join(", ")}</p>

                                        <div className="flex flex-wrap gap-1.5 mb-4">
                                            {paper.tags && paper.tags.map((tag) => (
                                                <span key={tag} className="px-1.5 py-0.5 rounded bg-gray-50 dark:bg-slate-800/80 text-gray-500 dark:text-slate-400 text-[10px] font-medium border border-gray-200/50 dark:border-slate-700/50">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>

                                        <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-slate-500 mt-auto pt-3 border-t border-gray-100 dark:border-slate-800/80">
                                            <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{timeAgo(paper.created_at)}</div>
                                            <div className="flex items-center gap-1.5 font-medium">PDF Document</div>
                                        </div>
                                    </CardContent>
                                </Card>
                                </motion.div>
                            ))}
                        </div>
                    )}

                    {filteredPapers.length === 0 && (
                        <div className="border border-gray-200 dark:border-slate-800 border-dashed rounded-2xl p-12 text-center text-gray-400 dark:text-gray-500">
                            <Search className="w-10 h-10 mx-auto mb-4 opacity-50" />
                            <p>No papers match your search.</p>
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}
