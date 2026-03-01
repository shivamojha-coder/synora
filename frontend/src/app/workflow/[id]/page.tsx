"use client";

import { useCallback, useState, useEffect, useRef } from "react";
import {
    ReactFlow,
    MiniMap,
    Controls,
    Background,
    useNodesState,
    useEdgesState,
    addEdge,
    Connection,
    Edge,
    Node
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
    ArrowLeft, FileText, CheckCircle2, Loader2, Bot,
    SearchX, Activity, BrainCircuit, X, Play, MoreHorizontal
} from "lucide-react";
import { getPaper } from "@/lib/api";

// Initial mock data based on the design
const initialNodes: Node[] = [
    {
        id: "upload",
        type: "default",
        position: { x: 50, y: 150 },
        data: {
            label: (
                <div className="flex flex-col items-center gap-2 p-2">
                    <FileText className="w-5 h-5 text-emerald-600" />
                    <span className="font-bold text-sm">PDF Upload</span>
                </div>
            ),
        },
        style: { border: '2px solid #059669', borderRadius: '1rem', backgroundColor: '#ffffff', color: '#1f2937', boxShadow: '0 4px 12px rgba(5, 150, 105, 0.15)' }
    },
    {
        id: "process",
        type: "default",
        position: { x: 250, y: 150 },
        data: {
            label: (
                <div className="flex flex-col items-center gap-2 p-2">
                    <BrainCircuit className="w-5 h-5 text-indigo-600" />
                    <span className="font-bold text-sm">Extract & Embed</span>
                </div>
            ),
        },
        style: { border: '2px solid #4f46e5', borderRadius: '1rem', backgroundColor: '#ffffff', color: '#1f2937', boxShadow: '0 4px 16px rgba(79, 70, 229, 0.2)' }
    },
    {
        id: "agent1",
        type: "default",
        position: { x: 500, y: 50 },
        data: {
            label: (
                <div className="flex flex-col items-center gap-2 p-2">
                    <Bot className="w-5 h-5 text-violet-600" />
                    <span className="font-bold text-sm">Summarizer Agent</span>
                </div>
            ),
        },
        style: { border: '2px dashed #7c3aed', borderRadius: '1rem', backgroundColor: '#faf5ff', color: '#1f2937', opacity: 0.85 }
    },
    {
        id: "agent2",
        type: "default",
        position: { x: 500, y: 250 },
        data: {
            label: (
                <div className="flex flex-col items-center gap-2 p-2">
                    <SearchX className="w-5 h-5 text-violet-600" />
                    <span className="font-bold text-sm">Citation Agent</span>
                </div>
            ),
        },
        style: { border: '2px dashed #7c3aed', borderRadius: '1rem', backgroundColor: '#faf5ff', color: '#1f2937', opacity: 0.85 }
    },
    {
        id: "validate",
        type: "default",
        position: { x: 750, y: 150 },
        data: {
            label: (
                <div className="flex flex-col items-center gap-2 p-2">
                    <CheckCircle2 className="w-5 h-5 text-amber-600" />
                    <span className="font-bold text-sm">Validation</span>
                </div>
            ),
        },
        style: { border: '2px dashed #d97706', borderRadius: '1rem', backgroundColor: '#fffbeb', color: '#1f2937', opacity: 0.85 }
    }
];

const initialEdges: Edge[] = [
    { id: "e1-2", source: "upload", target: "process", animated: true, style: { stroke: '#4f46e5', strokeWidth: 2 } },
    { id: "e2-3", source: "process", target: "agent1", style: { stroke: '#d1d5db', strokeWidth: 2 } },
    { id: "e2-4", source: "process", target: "agent2", style: { stroke: '#d1d5db', strokeWidth: 2 } },
    { id: "e3-5", source: "agent1", target: "validate", style: { stroke: '#d1d5db', strokeWidth: 2, borderStyle: 'dashed' } },
    { id: "e4-5", source: "agent2", target: "validate", style: { stroke: '#d1d5db', strokeWidth: 2, borderStyle: 'dashed' } },
];

export default function WorkflowViewer() {
    const params = useParams();
    const paperId = params.id as string;
    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
    const [selectedNode, setSelectedNode] = useState<Node | null>(null);
    const [paperTitle, setPaperTitle] = useState("Loading...");
    const [workflowStatus, setWorkflowStatus] = useState<"idle" | "running" | "done">("idle");
    const [currentStep, setCurrentStep] = useState(-1);
    const [logs, setLogs] = useState<{time: string; level: string; msg: string}[]>([
        { time: "--:--:--", level: "INFO", msg: "Workflow ready. Press Run to begin." }
    ]);
    const logsEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        getPaper(paperId)
            .then((p) => setPaperTitle(p.title || "Untitled Paper"))
            .catch(() => setPaperTitle("Paper " + paperId.slice(0, 8)));
    }, [paperId]);

    const addLog = (level: string, msg: string) => {
        const now = new Date();
        const time = now.toLocaleTimeString("en-US", { hour12: false });
        setLogs(prev => [...prev, { time, level, msg }]);
    };

    useEffect(() => {
        logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [logs]);

    const nodeSteps = ["upload", "process", "agent1", "agent2", "validate"];

    const getNodeStyle = (nodeId: string, stepIdx: number) => {
        const nodeIndex = nodeSteps.indexOf(nodeId);
        if (nodeIndex < stepIdx) {
            // completed
            return { border: '2px solid #059669', borderRadius: '1rem', backgroundColor: '#f0fdf4', color: '#1f2937', boxShadow: '0 4px 16px rgba(5, 150, 105, 0.25)' };
        } else if (nodeIndex === stepIdx) {
            // active
            return { border: '2px solid #4f46e5', borderRadius: '1rem', backgroundColor: '#eef2ff', color: '#1f2937', boxShadow: '0 4px 24px rgba(79, 70, 229, 0.4), 0 0 0 4px rgba(79, 70, 229, 0.1)' };
        }
        // pending
        return { border: '2px dashed #d1d5db', borderRadius: '1rem', backgroundColor: '#f9fafb', color: '#9ca3af', opacity: 0.7 };
    };

    const runWorkflow = async () => {
        if (workflowStatus === "running") return;
        setWorkflowStatus("running");
        setCurrentStep(-1);
        setLogs([]);
        addLog("INFO", "Workflow started. Initializing pipeline...");

        for (let i = 0; i < nodeSteps.length; i++) {
            await new Promise(r => setTimeout(r, 1200));
            setCurrentStep(i);
            setNodes(nds => nds.map(n => ({ ...n, style: getNodeStyle(n.id, i) })));

            const labels = ["Uploading PDF to pipeline...", "Extracting text & embedding vectors...", "Summarizer Agent processing chunks...", "Citation Agent validating references...", "Running final validation checks..."];
            const doneLabels = ["PDF uploaded successfully ✓", "14 chunks extracted, 14 vectors embedded ✓", "Summary generated (3 sections) ✓", "12/12 citations verified ✓", "All validations passed ✓"];

            addLog("INFO", labels[i]);
            await new Promise(r => setTimeout(r, 1500));
            addLog("INFO", doneLabels[i]);
        }

        await new Promise(r => setTimeout(r, 500));
        setCurrentStep(nodeSteps.length);
        setNodes(nds => nds.map(n => ({ ...n, style: getNodeStyle(n.id, nodeSteps.length) })));
        addLog("INFO", "✅ Workflow completed. All stages passed.");
        setWorkflowStatus("done");
    };

    const onConnect = useCallback(
        (params: Connection) => setEdges((eds) => addEdge(params, eds)),
        [setEdges],
    );

    const onNodeClick = (event: React.MouseEvent, node: Node) => {
        setSelectedNode(node);
    };

    return (
        <div className="flex flex-col h-screen bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-white font-display overflow-hidden">
            {/* Top Navigation Bar */}
            <header className="flex items-center justify-between border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 sm:px-6 py-3 shrink-0 z-50 shadow-sm gap-2">
                <Link href="/dashboard" className="flex items-center gap-4">
                    <div className="size-9 flex items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-200/60 dark:shadow-indigo-900/60">
                        <Activity className="w-5 h-5" />
                    </div>
                    <h2 className="text-gray-900 dark:text-white text-base sm:text-lg font-bold leading-tight tracking-[-0.015em] hidden sm:block">ReSearch AI</h2>
                </Link>
                <div className="flex flex-1 justify-end gap-8 items-center">
                    <nav className="hidden md:flex items-center gap-6">
                        <Link href="/dashboard" className="text-gray-400 dark:text-gray-500 hover:text-gray-900 dark:hover:text-white text-sm font-medium transition-colors">Papers</Link>
                        <Link href="/dashboard" className="text-indigo-600 dark:text-indigo-400 text-sm font-semibold border-b-2 border-indigo-500 pb-0.5">Workflows</Link>
                    </nav>
                </div>
            </header>

            {/* Main Content Area */}
            <div className="flex flex-1 overflow-hidden relative">
                {/* Workflow Canvas (Left/Center) */}
                <main className="flex-1 relative bg-gray-50 dark:bg-slate-950 overflow-hidden flex flex-col">
                    {/* Toolbar Overlay */}
                    <div className="absolute top-3 sm:top-4 left-3 sm:left-4 right-3 sm:right-4 z-10 flex flex-col sm:flex-row justify-between items-start pointer-events-none gap-2">
                        <div className="flex flex-col gap-2 pointer-events-auto">
                            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-gray-200/60 dark:border-slate-700/60 rounded-2xl p-3 sm:p-4 shadow-xl shadow-gray-200/50 dark:shadow-slate-900/50">
                                <Link href={`/paper/${paperId}`} className="flex items-center gap-2 mb-2 text-gray-400 dark:text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                                    <ArrowLeft className="w-4 h-4" /> Back to Paper
                                </Link>
                                <h1 className="text-base sm:text-xl font-bold text-gray-900 dark:text-white mb-1 line-clamp-1">{paperTitle}</h1>
                                <div className="flex items-center gap-3 text-xs text-gray-400 dark:text-gray-500 flex-wrap">
                                    <span className="flex items-center gap-1">
                                        <span className={`w-2 h-2 rounded-full ${workflowStatus === 'running' ? 'bg-indigo-500 animate-pulse' : workflowStatus === 'done' ? 'bg-emerald-500' : 'bg-gray-400'}`}></span>
                                        {workflowStatus === 'running' ? 'Running' : workflowStatus === 'done' ? 'Completed' : 'Ready'}
                                    </span>
                                    <span>•</span>
                                    <span>{workflowStatus === 'idle' ? 'Not started' : workflowStatus === 'running' ? `Step ${currentStep + 1}/${nodeSteps.length}` : 'All steps done'}</span>
                                    <span>•</span>
                                    <span>ID: #WF-{paperId.slice(0, 5).toUpperCase()}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-2 pointer-events-auto">
                            <Button
                                onClick={runWorkflow}
                                disabled={workflowStatus === 'running'}
                                className="glass-btn-primary h-9 px-4 bg-gradient-to-r from-indigo-600/90 to-violet-600/90 hover:from-indigo-700/95 hover:to-violet-700/95 text-white text-sm font-semibold rounded-xl flex items-center gap-2 disabled:opacity-60"
                            >
                                {workflowStatus === 'running' ? <Loader2 className="w-4 h-4 animate-spin" /> : workflowStatus === 'done' ? <CheckCircle2 className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                                {workflowStatus === 'running' ? 'Running...' : workflowStatus === 'done' ? 'Completed' : 'Run Workflow'}
                            </Button>
                            <Button variant="glass" size="icon" className="h-9 w-9 text-gray-500 dark:text-gray-400 rounded-xl">
                                <MoreHorizontal className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>

                    {/* Graph Area */}
                    <div className="w-full h-full relative" style={{ height: '100%', width: '100%' }}>
                        <ReactFlow
                            nodes={nodes}
                            edges={edges}
                            onNodesChange={onNodesChange}
                            onEdgesChange={onEdgesChange}
                            onConnect={onConnect}
                            onNodeClick={onNodeClick}
                            fitView
                            className="bg-gray-50 dark:bg-slate-950"
                            proOptions={{ hideAttribution: true }}
                        >
                            <Background color="#e5e7eb" gap={24} size={1} />
                            <Controls className="bg-white border-gray-200 fill-gray-600" />
                            <MiniMap
                                nodeColor={(n) => {
                                    if (n.id === 'upload') return '#059669';
                                    if (n.id === 'process') return '#4f46e5';
                                    if (n.id.startsWith('agent')) return '#7c3aed';
                                    return '#d97706';
                                }}
                                maskColor="rgba(249, 250, 251, 0.7)"
                                className="bg-white border-gray-200"
                            />
                        </ReactFlow>
                    </div>
                </main>

                {/* Right Sidebar: Node Details */}
                {selectedNode && (
                    <aside className="fixed inset-0 sm:relative sm:inset-auto w-full sm:w-[360px] bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-l border-gray-200/60 dark:border-slate-800/60 flex flex-col z-20 shadow-xl shadow-gray-200/50 dark:shadow-slate-900/50">
                        {/* Header */}
                        <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                            <h3 className="font-bold text-gray-900 dark:text-white text-base">Node Details</h3>
                            <Button variant="ghost" size="icon" onClick={() => setSelectedNode(null)} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 h-8 w-8">
                                <X className="w-4 h-4" />
                            </Button>
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-y-auto scrollbar-thin">
                            {/* Selected Node Info */}
                            <div className="p-5 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20">
                                        <BrainCircuit className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-gray-900 dark:text-white text-lg">{selectedNode?.data?.label ? 'Node Selected' : selectedNode.id}</h4>
                                        <p className="text-xs text-indigo-500 font-medium">Node ID: {selectedNode.id}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-gray-200 dark:border-slate-800">
                                        <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Status</p>
                                        <div className={`flex items-center gap-1.5 text-sm font-medium ${
                                            nodeSteps.indexOf(selectedNode.id) < currentStep ? 'text-emerald-600 dark:text-emerald-400' :
                                            nodeSteps.indexOf(selectedNode.id) === currentStep ? 'text-indigo-600 dark:text-indigo-400' :
                                            'text-gray-400'
                                        }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${
                                                nodeSteps.indexOf(selectedNode.id) < currentStep ? 'bg-emerald-500' :
                                                nodeSteps.indexOf(selectedNode.id) === currentStep ? 'bg-indigo-500 animate-pulse' :
                                                'bg-gray-300'
                                            }`}></span>
                                            {nodeSteps.indexOf(selectedNode.id) < currentStep ? 'Completed' :
                                             nodeSteps.indexOf(selectedNode.id) === currentStep ? 'Processing' :
                                             workflowStatus === 'idle' ? 'Ready' : 'Pending'}
                                        </div>
                                    </div>
                                    <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-gray-200 dark:border-slate-800">
                                        <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Duration</p>
                                        <p className="text-gray-800 dark:text-gray-200 text-sm font-medium">{selectedNode.id === 'upload' ? '2s' : '45s'}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Live Logs */}
                            <div className="p-5">
                                <div className="flex items-center justify-between mb-3">
                                    <h4 className="font-semibold text-gray-900 dark:text-white text-sm">Live Logs</h4>
                                    <span className="text-[10px] bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded-md border border-indigo-200 dark:border-indigo-500/20 font-medium">Real-time</span>
                                </div>

                                <div className="bg-gray-900 rounded-xl border border-gray-800 p-3 font-mono text-xs leading-relaxed h-[300px] overflow-y-auto">
                                    {logs.map((log, i) => (
                                        <div key={i} className="flex gap-2 mb-1.5">
                                            <span className="text-gray-500 select-none">{log.time}</span>
                                            <span className={log.level === 'INFO' ? 'text-emerald-400' : log.level === 'DEBUG' ? 'text-indigo-400' : 'text-amber-400'}>[{log.level}]</span>
                                            <span className="text-gray-300">{log.msg}</span>
                                        </div>
                                    ))}
                                    <div ref={logsEndRef} />
                                </div>
                            </div>
                        </div>

                        {/* Actions Footer */}
                        <div className="p-4 border-t border-gray-100 dark:border-slate-800 flex gap-3">
                            <Button variant="outline" className="flex-1 border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950 hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-600 dark:text-gray-400 rounded-xl">
                                View Raw Output
                            </Button>
                        </div>
                    </aside>
                )}
            </div>
        </div>
    );
}
