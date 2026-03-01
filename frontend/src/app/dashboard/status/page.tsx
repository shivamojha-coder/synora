"use client";

import { useState } from "react";
import {
    ShieldCheck, ShieldAlert, AlertTriangle, CheckCircle2,
    Clock, ExternalLink, FileText, RefreshCw, Bell, BellOff,
    ChevronDown, ChevronRight, Search
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

/* ------------------------------------------------------------------ */
/*  Mock Data                                                         */
/* ------------------------------------------------------------------ */

const monitoredPapers = [
    {
        id: "demo-1",
        title: "Attention Is All You Need",
        authors: "Vaswani et al.",
        doi: "10.48550/arXiv.1706.03762",
        lastChecked: "2 hours ago",
        status: "active",
        retractionStatus: "none",
        corrections: [],
        citationCount: 128_421,
        citationDelta: "+342 this week",
        events: [
            { type: "citation_milestone", text: "Crossed 128,000 citations", date: "Feb 25, 2026", severity: "info" },
            { type: "new_version", text: "No new versions detected", date: "Feb 20, 2026", severity: "info" },
        ],
        monitoring: true,
    },
    {
        id: "demo-2",
        title: "BERT: Pre-training of Deep Bidirectional Transformers",
        authors: "Devlin et al.",
        doi: "10.48550/arXiv.1810.04805",
        lastChecked: "1 hour ago",
        status: "active",
        retractionStatus: "none",
        corrections: [
            { date: "Mar 2019", note: "Erratum: Table 5 results corrected for SQuAD 2.0 baseline" },
        ],
        citationCount: 95_230,
        citationDelta: "+198 this week",
        events: [
            { type: "correction", text: "Historical correction noted (Mar 2019)", date: "Mar 15, 2019", severity: "warning" },
        ],
        monitoring: true,
    },
    {
        id: "demo-3",
        title: "Deep Residual Learning for Image Recognition",
        authors: "He et al.",
        doi: "10.48550/arXiv.1512.03385",
        lastChecked: "3 hours ago",
        status: "active",
        retractionStatus: "none",
        corrections: [],
        citationCount: 210_845,
        citationDelta: "+521 this week",
        events: [],
        monitoring: true,
    },
    {
        id: "demo-4",
        title: "Generative Adversarial Nets",
        authors: "Goodfellow et al.",
        doi: "10.48550/arXiv.1406.2661",
        lastChecked: "30 minutes ago",
        status: "active",
        retractionStatus: "none",
        corrections: [],
        citationCount: 68_912,
        citationDelta: "+87 this week",
        events: [
            { type: "expression_of_concern", text: "No concerns or retractions", date: "Feb 27, 2026", severity: "info" },
        ],
        monitoring: false,
    },
];

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

export default function StatusPage() {
    const [search, setSearch] = useState("");
    const [expandedPaper, setExpandedPaper] = useState<string | null>("demo-1");

    const filtered = monitoredPapers.filter(
        (p) =>
            p.title.toLowerCase().includes(search.toLowerCase()) ||
            p.authors.toLowerCase().includes(search.toLowerCase())
    );

    const statusIcon = (retStatus: string) => {
        if (retStatus === "retracted") return <ShieldAlert className="w-5 h-5 text-red-500" />;
        if (retStatus === "concern") return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
        return <ShieldCheck className="w-5 h-5 text-green-500" />;
    };

    const statusLabel = (retStatus: string) => {
        if (retStatus === "retracted") return { text: "RETRACTED", cls: "text-red-600 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-500/10 dark:border-red-500/20" };
        if (retStatus === "concern") return { text: "CONCERN", cls: "text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/20" };
        return { text: "CLEAN", cls: "text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/20" };
    };

    return (
        <ScrollArea className="flex-1">
            <div className="p-4 sm:p-8 max-w-5xl mx-auto space-y-6 sm:space-y-8">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                        <ShieldCheck className="w-7 h-7 text-emerald-500" />
                        Living Document Status
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                        Monitor retraction status, correction notices, and citation health for your library papers.
                    </p>
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                    {[
                        { label: "Monitored Papers", value: monitoredPapers.filter((p) => p.monitoring).length, icon: FileText, color: "text-indigo-500", bg: "bg-indigo-50" },
                        { label: "Clean Status", value: monitoredPapers.filter((p) => p.retractionStatus === "none").length, icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-50" },
                        { label: "Corrections Found", value: monitoredPapers.reduce((s, p) => s + p.corrections.length, 0), icon: AlertTriangle, color: "text-amber-500", bg: "bg-amber-50" },
                        { label: "Retractions", value: monitoredPapers.filter((p) => p.retractionStatus === "retracted").length, icon: ShieldAlert, color: "text-red-500", bg: "bg-red-50" },
                    ].map((card) => (
                        <div key={card.label} className="rounded-2xl border border-gray-200/60 bg-white/70 dark:border-slate-800/60 dark:bg-slate-900/70 backdrop-blur-md p-4 shadow-sm hover:shadow-lg hover:shadow-indigo-50/50 dark:hover:shadow-indigo-900/20 transition-all hover:-translate-y-1 duration-300">
                            <div className="flex items-center justify-between mb-2">
                                <div className={`p-2 rounded-xl ${card.bg}`}>
                                    <card.icon className={`w-5 h-5 ${card.color}`} />
                                </div>
                            </div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">{card.value}</p>
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{card.label}</p>
                        </div>
                    ))}
                </div>

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search monitored papers..."
                        className="pl-10 bg-white border-gray-200 text-gray-800 placeholder:text-gray-400 dark:bg-slate-800 dark:border-slate-700 dark:text-gray-200 dark:placeholder:text-gray-500 rounded-xl"
                    />
                </div>

                {/* Paper list */}
                <div className="space-y-3">
                    {filtered.map((paper) => {
                        const isExpanded = expandedPaper === paper.id;
                        const label = statusLabel(paper.retractionStatus);

                        return (
                            <div
                                key={paper.id}
                                className="rounded-2xl border border-gray-200/60 bg-white/70 dark:border-slate-800/60 dark:bg-slate-900/70 backdrop-blur-md overflow-hidden transition-all shadow-sm hover:shadow-lg hover:shadow-indigo-50/50 dark:hover:shadow-indigo-900/20 hover:-translate-y-0.5 duration-300"
                            >
                                {/* Row header */}
                                <button
                                    onClick={() => setExpandedPaper(isExpanded ? null : paper.id)}
                                    className="w-full flex items-center flex-wrap sm:flex-nowrap gap-3 sm:gap-4 px-4 sm:px-5 py-3 sm:py-4 text-left hover:bg-gray-50/80 dark:hover:bg-slate-800/80 transition-colors"
                                >
                                    {statusIcon(paper.retractionStatus)}
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">{paper.title}</h3>
                                        <p className="text-xs text-gray-400 dark:text-gray-500">{paper.authors} &middot; {paper.doi}</p>
                                    </div>

                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${label.cls}`}>
                                        {label.text}
                                    </span>

                                    <div className="hidden sm:flex items-center gap-2 text-xs text-gray-400">
                                        <Clock className="w-3 h-3" />
                                        {paper.lastChecked}
                                    </div>

                                    {paper.monitoring ? (
                                        <Bell className="w-4 h-4 text-indigo-500" />
                                    ) : (
                                        <BellOff className="w-4 h-4 text-gray-300" />
                                    )}

                                    {isExpanded ? (
                                        <ChevronDown className="w-4 h-4 text-gray-400" />
                                    ) : (
                                        <ChevronRight className="w-4 h-4 text-gray-400" />
                                    )}
                                </button>

                                {/* Expanded details */}
                                {isExpanded && (
                                    <div className="px-5 pb-5 pt-1 border-t border-gray-100 dark:border-slate-800 space-y-4">
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                                            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 dark:bg-slate-800 dark:border-slate-700">
                                                <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">Total Citations</p>
                                                <p className="text-lg font-bold text-gray-900 dark:text-white">{paper.citationCount.toLocaleString("en-US")}</p>
                                                <p className="text-xs text-emerald-600 dark:text-emerald-400">{paper.citationDelta}</p>
                                            </div>
                                            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 dark:bg-slate-800 dark:border-slate-700">
                                                <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">Retraction Status</p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    {statusIcon(paper.retractionStatus)}
                                                    <span className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                                                        {paper.retractionStatus === "none" ? "No Issues" : paper.retractionStatus}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 dark:bg-slate-800 dark:border-slate-700">
                                                <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">Corrections</p>
                                                <p className="text-lg font-bold text-gray-900 dark:text-white">{paper.corrections.length}</p>
                                                <p className="text-xs text-gray-400 dark:text-gray-500">
                                                    {paper.corrections.length === 0 ? "No corrections filed" : "See below"}
                                                </p>
                                            </div>
                                        </div>

                                        {paper.corrections.length > 0 && (
                                            <div>
                                                <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2">Correction History</h4>
                                                <div className="space-y-2">
                                                    {paper.corrections.map((corr, ci) => (
                                                        <div key={ci} className="flex items-start gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/20">
                                                            <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                                                            <div>
                                                                <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">{corr.date}</p>
                                                                <p className="text-xs text-gray-500 dark:text-gray-400">{corr.note}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {paper.events.length > 0 && (
                                            <div>
                                                <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2">Recent Events</h4>
                                                <div className="space-y-2">
                                                    {paper.events.map((evt, ei) => (
                                                        <div key={ei} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100 dark:bg-slate-800 dark:border-slate-700">
                                                            {evt.severity === "warning" ? (
                                                                <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                                                            ) : (
                                                                <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                                                            )}
                                                            <div className="flex-1">
                                                                <p className="text-xs text-gray-700 dark:text-gray-300">{evt.text}</p>
                                                                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">{evt.date}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex items-center gap-3">
                                            <Button variant="outline" size="sm" className="border-gray-200 bg-white text-gray-600 text-xs gap-2 rounded-lg hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-400 dark:hover:bg-slate-700">
                                                <RefreshCw className="w-3.5 h-3.5" />
                                                Re-check Now
                                            </Button>
                                            <Button variant="outline" size="sm" className="border-gray-200 bg-white text-gray-600 text-xs gap-2 rounded-lg hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-400 dark:hover:bg-slate-700">
                                                <ExternalLink className="w-3.5 h-3.5" />
                                                View on Retraction Watch
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </ScrollArea>
    );
}
