"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, Play, Loader2, Download, AlertCircle } from "lucide-react";
import { comparePapers, getPapers, type CompareResponse, type Paper } from "@/lib/api";

function displayAuthors(authors: Paper["authors"]) {
    if (!authors || authors.length === 0) return "Unknown";
    return authors.slice(0, 2).join(", ") + (authors.length > 2 ? " et al." : "");
}

export default function ComparePapersPage() {
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isComparing, setIsComparing] = useState(false);
    const [result, setResult] = useState<CompareResponse | null>(null);
    const [papers, setPapers] = useState<Paper[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            setError(null);
            try {
                const all = await getPapers();
                // Only show processed papers for comparison.
                setPapers(all.filter((p) => p.status === "ready"));
            } catch (e: any) {
                setError(e?.message || "Failed to load papers.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const paperById = useMemo(() => {
        const map = new Map<string, Paper>();
        for (const p of papers) map.set(p.id, p);
        return map;
    }, [papers]);

    const handleAddPaper = (id: string) => {
        if (selectedIds.length < 3 && !selectedIds.includes(id)) {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handleRemovePaper = (id: string) => {
        setSelectedIds(selectedIds.filter(pid => pid !== id));
        if (selectedIds.length <= 1) setResult(null);
    };

    const handleCompare = async () => {
        setIsComparing(true);
        setResult(null);
        setError(null);
        try {
            const data = await comparePapers(selectedIds);
            setResult(data);
        } catch (e: any) {
            setError(e?.message || "Comparison failed.");
        } finally {
            setIsComparing(false);
        }
    };

    return (
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 max-w-7xl mx-auto w-full">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-6 sm:mb-8 gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-2">Multi-Paper Comparison</h1>
                    <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 max-w-2xl">
                        Select up to 3 processed papers from your library. Our AI agents will systematically extract and tabulate methodologies, datasets, and results for side-by-side analysis.
                    </p>
                </div>
                <Button
                    onClick={handleCompare}
                    disabled={selectedIds.length < 2 || isComparing}
                    className="glass-btn-primary bg-gradient-to-r from-indigo-600/90 to-violet-600/90 hover:from-indigo-700/95 hover:to-violet-700/95 text-white rounded-xl w-full sm:w-auto shrink-0"
                >
                    {isComparing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Play className="w-4 h-4 mr-2" />}
                    Run Analysis
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                {/* Render selected slots */}
                {[0, 1, 2].map((index) => {
                    const selectedId = selectedIds[index];
                    const paper = selectedId ? paperById.get(selectedId) : undefined;

                    return (
                        <Card key={index} className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border-gray-200/60 dark:border-slate-800/60 flex flex-col h-48 rounded-2xl hover:shadow-lg hover:shadow-indigo-50/50 dark:hover:shadow-indigo-900/20 transition-all">
                            <CardHeader className="pb-3 border-b border-gray-100 dark:border-slate-800">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-sm font-medium text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                                        Paper {index + 1}
                                    </CardTitle>
                                    {paper && (
                                        <Button variant="ghost" size="icon" onClick={() => handleRemovePaper(paper.id)} className="h-6 w-6 text-gray-400 dark:text-gray-500 hover:text-red-500">
                                            <X className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent className="flex-1 flex flex-col justify-center pt-4">
                                {paper ? (
                                    <div>
                                        <h3 className="font-bold text-gray-900 dark:text-white line-clamp-2 mb-1">{paper.title}</h3>
                                        <p className="text-sm text-gray-400 dark:text-gray-500">{displayAuthors(paper.authors)}</p>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-full space-y-3">
                                        <Select onValueChange={handleAddPaper} disabled={isComparing || loading || papers.length === 0}>
                                            <SelectTrigger className="w-full bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-800 text-gray-700 dark:text-gray-300 rounded-xl">
                                                <SelectValue placeholder={loading ? "Loading..." : "Select a paper..."} />
                                            </SelectTrigger>
                                            <SelectContent className="bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-gray-700 dark:text-gray-300 rounded-xl">
                                                {papers.map((p) => (
                                                    <SelectItem key={p.id} value={p.id} disabled={selectedIds.includes(p.id)}>
                                                        <span className="truncate max-w-[220px] inline-block align-bottom">{p.title}</span>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            {error && (
                <div className="border border-red-200 dark:border-red-500/20 rounded-2xl bg-red-50/60 dark:bg-red-500/10 p-4 mb-8 text-sm text-red-700 dark:text-red-300">
                    {error}
                </div>
            )}

            {!loading && papers.length === 0 && (
                <div className="border border-gray-200 dark:border-slate-800 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center text-center text-gray-400 dark:text-gray-500 mb-8">
                    <AlertCircle className="w-10 h-10 mb-4 opacity-50" />
                    <p>No processed papers found. Upload and process at least 2 PDFs first.</p>
                </div>
            )}

            {/* Loading State */}
            {isComparing && (
                <div className="border border-gray-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-12 flex flex-col items-center justify-center text-center shadow-sm">
                    <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Cross-Referencing Methodologies</h3>
                    <p className="text-gray-400 dark:text-gray-500 text-sm max-w-md">The agent router is currently analyzing the embeddings of the selected papers to synthesize a structural comparison.</p>
                </div>
            )}

            {/* Results Table */}
            {result && !isComparing && (
                <div className="border border-gray-200/60 dark:border-slate-800/60 rounded-2xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md overflow-hidden shadow-lg shadow-gray-100/50 dark:shadow-slate-900/50">
                    <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50">
                        <div className="flex items-center gap-2">
                            <span className="flex h-2 w-2 rounded-full bg-emerald-500"></span>
                            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Analysis Complete</span>
                        </div>
                        <Button variant="outline" size="sm" disabled className="h-8 border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-400 gap-2 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800">
                            <Download className="w-3.5 h-3.5" /> Export CSV
                        </Button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr>
                                    <th className="p-4 border-b border-r border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800 font-semibold text-gray-600 dark:text-gray-400 w-1/5 min-w-[150px]">Aspect</th>
                                    {result.paper_ids.map((paperId, i) => (
                                        <th key={paperId} className="p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800 font-semibold text-indigo-600 dark:text-indigo-400 w-2/5 min-w-[300px]">
                                            <span className="text-xs text-gray-400 dark:text-gray-500 block mb-1">PAPER {i + 1}</span>
                                            {result.paper_titles?.[paperId] || paperById.get(paperId)?.title || paperId}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                                {result.aspects.map((aspect) => (
                                    <tr key={aspect} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors">
                                        <td className="p-4 border-r border-gray-100 dark:border-slate-800 font-medium text-gray-700 dark:text-gray-300 align-top bg-gray-50/30 dark:bg-slate-900/30">
                                            {aspect}
                                        </td>
                                        {result.paper_ids.map((paperId) => (
                                            <td key={`${paperId}-${aspect}`} className="p-4 text-gray-500 dark:text-gray-400 align-top text-sm leading-relaxed">
                                                {result.comparison?.[aspect]?.[paperId] || "N/A"}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {selectedIds.length < 2 && !result && !isComparing && (
                <div className="border border-gray-200 dark:border-slate-800 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center text-center text-gray-400 dark:text-gray-500">
                    <AlertCircle className="w-10 h-10 mb-4 opacity-50" />
                    <p>Select at least two papers from the dropdowns above to begin comparison.</p>
                </div>
            )}
        </div>
    );
}
