"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Sparkles, BookOpenCheck, Copy, Download, Trash } from "lucide-react";

// Mock data
const availablePapers = [
    { id: "1", title: "Attention Is All You Need", authors: "Vaswani et al." },
    { id: "2", title: "BERT: Pre-training of Deep Bidirectional Transformers", authors: "Devlin et al." },
    { id: "3", title: "Language Models are Few-Shot Learners", authors: "Brown et al." }
];

const mockReview = `
The evolution of natural language processing has been significantly accelerated by the introduction of the Transformer architecture [Vaswani et al. 2017]. Relying entirely on self-attention mechanisms, Transformers dispensed with recurrence and convolutions, leading to unprecedented parallelization capabilities during training.

Building upon this foundation, bidirectional architectures such as BERT [Devlin et al. 2018] demonstrated that pre-training deep bidirectional representations from unlabeled text by jointly conditioning on both left and right context leads to state-of-the-art results across a multitude of NLP tasks, including question answering and natural language inference.

Subsequently, the paradigm shifted from fine-tuning task-specific models to few-shot or zero-shot learning capabilities, largely pioneered by scaling up autoregressive models. As shown by Brown et al. (2020), massive language models with hundreds of billions of parameters can perform competitive few-shot learning directly from prompts without gradient updates, fundamentally altering how researchers approach task specification.
`;

export default function LitReviewPage() {
    const [selectedPapers, setSelectedPapers] = useState<string[]>([]);
    const [topic, setTopic] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [review, setReview] = useState<string | null>(null);

    const handleTogglePaper = (id: string) => {
        if (selectedPapers.includes(id)) {
            setSelectedPapers(selectedPapers.filter(p => p !== id));
        } else {
            setSelectedPapers([...selectedPapers, id]);
        }
    };

    const handleGenerate = () => {
        setIsGenerating(true);
        setReview(null);
        setTimeout(() => {
            setReview(mockReview);
            setIsGenerating(false);
        }, 3000);
    };

    return (
        <div className="flex flex-col lg:flex-row h-full">
            {/* Left Panel: Inputs */}
            <div className="w-full lg:w-1/3 border-r border-gray-200/60 dark:border-slate-800/60 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md p-6 overflow-y-auto">
                <div className="flex items-center gap-3 text-indigo-600 mb-6">
                    <div className="p-2.5 bg-gradient-to-br from-indigo-100 to-violet-100 dark:from-indigo-500/20 dark:to-violet-500/20 rounded-xl">
                        <BookOpenCheck className="w-6 h-6" />
                    </div>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">Lit Review Generator</h1>
                </div>

                <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 border-b border-gray-100 dark:border-slate-800 pb-6">
                    Synthesize findings across multiple sources into a coherent academic narrative complete with inline citations.
                </p>

                <div className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Research Question / Topic</label>
                        <Textarea
                            placeholder="e.g., How has the Transformer architecture influenced zero-shot learning capabilities in large language models?"
                            className="bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 focus-visible:ring-indigo-500/50 resize-none h-32 text-gray-800 dark:text-gray-200 rounded-xl placeholder:text-gray-400 dark:placeholder:text-gray-500"
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 ml-1">Select Source Papers ({selectedPapers.length})</label>
                        <div className="space-y-2 max-h-64 overflow-y-auto pr-2 scrollbar-thin">
                            {availablePapers.map((paper) => (
                                <div
                                    key={paper.id}
                                    onClick={() => handleTogglePaper(paper.id)}
                                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3
                                    ${selectedPapers.includes(paper.id)
                                            ? 'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-300 dark:border-indigo-500/30 shadow-sm shadow-indigo-100 dark:shadow-indigo-900/20'
                                            : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600 hover:bg-gray-100/50 dark:hover:bg-slate-700/50'}`}
                                >
                                    <div className={`w-4 h-4 rounded border mt-0.5 flex items-center justify-center shrink-0
                                    ${selectedPapers.includes(paper.id) ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-300 dark:border-slate-600'}`}>
                                        {selectedPapers.includes(paper.id) && <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                    </div>
                                    <div>
                                        <p className={`text-sm font-medium line-clamp-1 ${selectedPapers.includes(paper.id) ? 'text-indigo-700 dark:text-indigo-400' : 'text-gray-700 dark:text-gray-300'}`}>
                                            {paper.title}
                                        </p>
                                        <p className="text-xs text-gray-400 dark:text-gray-500">{paper.authors}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <Button
                        className="glass-btn-primary w-full bg-gradient-to-r from-indigo-600/90 to-violet-600/90 hover:from-indigo-700/95 hover:to-violet-700/95 text-white font-semibold py-6 rounded-xl"
                        disabled={selectedPapers.length === 0 || !topic || isGenerating}
                        onClick={handleGenerate}
                    >
                        {isGenerating ? <Loader2 className="w-5 h-5 mr-3 animate-spin" /> : <Sparkles className="w-5 h-5 mr-3" />}
                        {isGenerating ? "Synthesizing Draft..." : "Generate Review"}
                    </Button>
                </div>
            </div>

            {/* Right Panel: Output */}
            <div className="w-full lg:w-2/3 bg-gray-50/50 dark:bg-slate-950/50 p-4 sm:p-8 flex flex-col items-center justify-center overflow-y-auto relative">
                {/* Generative overlay pattern */}
                <div className="absolute inset-0 bg-[url('/graph-paper.svg')] opacity-[0.02] pointer-events-none"></div>

                {!review && !isGenerating && (
                    <div className="text-center max-w-md p-8 border border-gray-200/60 dark:border-slate-700/60 border-dashed rounded-2xl bg-white/60 dark:bg-slate-900/60 backdrop-blur-md">
                        <div className="w-16 h-16 bg-gray-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
                            <BookOpenCheck className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300 mb-2">Awaiting Synthesis Context</h3>
                        <p className="text-sm text-gray-400 dark:text-gray-500 leading-relaxed">
                            Provide a specific research topic and select the papers you want to review.
                            The LangChain orchestrator will recursively summarize and integrate the evidence into a formatted draft.
                        </p>
                    </div>
                )}

                {isGenerating && (
                    <div className="w-full max-w-4xl space-y-6">
                        <div className="flex items-center gap-4 mb-8 border-b border-gray-200 dark:border-slate-700 pb-4">
                            <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
                            <div>
                                <p className="text-sm font-bold text-gray-800 dark:text-gray-200">Processing Document Indices</p>
                                <p className="text-xs text-gray-400 dark:text-gray-500">Cross-referencing selected papers against your prompt...</p>
                            </div>
                        </div>
                        {/* Skeletons */}
                        <div className="h-4 bg-gray-200/80 dark:bg-slate-700/80 rounded-lg w-full animate-pulse"></div>
                        <div className="h-4 bg-gray-200/80 dark:bg-slate-700/80 rounded-lg w-11/12 animate-pulse"></div>
                        <div className="h-4 bg-gray-200/80 dark:bg-slate-700/80 rounded-lg w-full animate-pulse"></div>
                        <div className="h-4 bg-gray-200/80 dark:bg-slate-700/80 rounded-lg w-4/5 animate-pulse mt-8"></div>
                        <div className="h-4 bg-gray-200/80 dark:bg-slate-700/80 rounded-lg w-full animate-pulse"></div>
                        <div className="h-4 bg-gray-200/80 dark:bg-slate-700/80 rounded-lg w-10/12 animate-pulse"></div>
                    </div>
                )}

                {review && !isGenerating && (
                    <Card className="w-full max-w-4xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md text-gray-900 dark:text-gray-100 shadow-xl shadow-gray-200/50 dark:shadow-slate-900/50 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500 relative z-10 rounded-2xl border-gray-200/60 dark:border-slate-800/60">
                        {/* Editor Toolbar */}
                        <div className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-6 py-3 flex items-center justify-between">
                            <span className="text-xs font-bold text-gray-400 dark:text-gray-500 tracking-wider">GENERATED DRAFT</span>
                            <div className="flex gap-2">
                                <Button variant="ghost" size="sm" className="h-8 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg">
                                    <Copy className="w-4 h-4 mr-2" /> Copy
                                </Button>
                                <Button variant="ghost" size="sm" className="h-8 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg">
                                    <Download className="w-4 h-4 mr-2" /> Export Word
                                </Button>
                            </div>
                        </div>

                        <CardContent className="p-5 sm:p-12">
                            <h2 className="text-2xl font-[serif] font-bold mb-8 text-gray-900 dark:text-white border-b border-gray-200 dark:border-slate-700 pb-4">
                                {topic || "Literature Review"}
                            </h2>

                            <div className="prose prose-gray prose-p:font-[serif] prose-p:leading-loose prose-p:text-gray-700 max-w-none">
                                {review.split('\n\n').map((paragraph, index) => (
                                    <p key={index}>
                                        {/* Bold inline citations for emphasis in UI */}
                                        {paragraph.split(/(\[[^[\]]+\]|\([^()]+[0-9]{4}[^()]*\))/g).map((chunk, i) => {
                                            if (chunk.match(/^\[|^[(].*[0-9]{4}.*[)]$/)) {
                                                return <span key={i} className="text-indigo-700 dark:text-indigo-400 font-bold bg-indigo-50 dark:bg-indigo-500/10 px-1 rounded cursor-help" title="View Source">{chunk}</span>
                                            }
                                            return chunk;
                                        })}
                                    </p>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
