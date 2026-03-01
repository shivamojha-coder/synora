"use client";

import { useState } from "react";
import Link from "next/link";
import { UserNav } from "./user-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
    BadgeCheck,
    BrainCircuit,
    GitCompare,
    GitBranch,
    Library,
    Lightbulb,
    Menu,
    Network,
    ShieldCheck,
    X,
} from "lucide-react";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [demoPaperId, setDemoPaperId] = useState("demo-1");

    useEffect(() => {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/papers`)
            .then(res => res.json())
            .then(data => {
                if (data && data.length > 0) {
                    setDemoPaperId(data[0].id);
                }
            })
            .catch(console.error);
    }, []);

    const linkBase =
        "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 border border-transparent";
    const linkInactive =
        "text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100 hover:bg-gray-100/60 dark:hover:bg-slate-800/60";
    const linkActive =
        "bg-white dark:bg-slate-800 border-gray-200/60 dark:border-slate-700/60 text-indigo-600 dark:text-indigo-400 shadow-sm";

    const isActive = (href: string) => {
        if (href === "/dashboard") return pathname === "/dashboard";
        if (href.startsWith("/dashboard/")) return pathname.startsWith(href);
        if (href.startsWith("/paper/")) return pathname.startsWith("/paper/");
        if (href.startsWith("/workflow/")) return pathname.startsWith("/workflow/");
        return pathname === href;
    };

    return (
        <div className="flex h-screen bg-gray-50/80 dark:bg-slate-950 text-gray-900 dark:text-gray-100 font-display antialiased overflow-hidden">
            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={`
                fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-gray-200/80 dark:border-slate-800 flex flex-col shadow-sm min-h-0
                transform transition-transform duration-200 ease-in-out
                lg:relative lg:translate-x-0
                ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
            `}>
                <div className="p-5 border-b border-gray-100 dark:border-slate-800/60 flex items-center justify-between">
                    <Link href="/dashboard" className="flex items-center gap-3">
                        <div className="flex items-center justify-center size-8 rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10 2v7.31" /><path d="M14 9.3V1.99" /><path d="M8.5 2h7" /><path d="M14 9.3a6.5 6.5 0 1 1-4 0" /><line x1="5.52" x2="18.48" y1="16" y2="16" /></svg>
                        </div>
                        <h2 className="text-[15px] font-semibold tracking-tight text-gray-900 dark:text-slate-100">ReSearch AI</h2>
                    </Link>
                    <button
                        className="lg:hidden p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400"
                        onClick={() => setSidebarOpen(false)}
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <nav className="flex-1 min-h-0 overflow-y-auto p-3 space-y-1">
                    <Link
                        href="/dashboard"
                        className={`${linkBase} ${isActive("/dashboard") ? linkActive : linkInactive}`}
                        onClick={() => setSidebarOpen(false)}
                    >
                        <Library className="w-5 h-5" />
                        Library
                    </Link>

                    <div className="pt-4">
                        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-2">
                            Modules
                        </p>
                        <div className="space-y-1">
                            <Link
                                href={`/paper/${demoPaperId}`}
                                className={`${linkBase} ${isActive(`/paper/${demoPaperId}`) ? linkActive : linkInactive}`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                <BrainCircuit className="w-5 h-5" />
                                Multi-Agent RAG
                            </Link>
                            <Link
                                href={`/workflow/${demoPaperId}`}
                                className={`${linkBase} ${isActive(`/workflow/${demoPaperId}`) ? linkActive : linkInactive}`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                <Network className="w-5 h-5" />
                                Workflow DAG
                            </Link>
                            <Link
                                href={`/paper/${demoPaperId}`}
                                className={`${linkBase} ${isActive(`/paper/${demoPaperId}`) ? linkActive : linkInactive}`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                <BadgeCheck className="w-5 h-5" />
                                Citation Validation
                            </Link>
                            <Link
                                href="/dashboard/status"
                                className={`${linkBase} ${isActive("/dashboard/status") ? linkActive : linkInactive}`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                <ShieldCheck className="w-5 h-5" />
                                Retraction Alerts
                            </Link>
                            <Link
                                href={`/paper/${demoPaperId}`}
                                className={`${linkBase} ${isActive(`/paper/${demoPaperId}`) ? linkActive : linkInactive}`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                <Lightbulb className="w-5 h-5" />
                                Gap Finder
                            </Link>
                        </div>
                    </div>

                    <div className="pt-4">
                        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-2">
                            Tools
                        </p>
                        <div className="space-y-1">
                            <Link
                                href="/dashboard#workflows"
                                className={`${linkBase} ${linkInactive}`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                <GitBranch className="w-5 h-5" />
                                Workflows
                            </Link>
                            <Link
                                href="/dashboard/compare"
                                className={`${linkBase} ${isActive("/dashboard/compare") ? linkActive : linkInactive}`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                <GitCompare className="w-5 h-5" />
                                Compare Papers
                            </Link>
                            <Link
                                href="/dashboard/lit-review"
                                className={`${linkBase} ${isActive("/dashboard/lit-review") ? linkActive : linkInactive}`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-book-open-check"><path d="M8 3H2v15h7c1.7 0 3 1.3 3 3V7c0-2.2-1.8-4-4-4Z" /><path d="m16 12 2 2 4-4" /><path d="M22 6V3h-6c-2.2 0-4 1.8-4 4v14c0-1.7 1.3-3 3-3h7v-2.3" /></svg>
                                Lit Review
                            </Link>
                            <Link
                                href="/dashboard/status"
                                className={`${linkBase} ${isActive("/dashboard/status") ? linkActive : linkInactive}`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                <ShieldCheck className="w-5 h-5" />
                                Status
                            </Link>
                        </div>
                    </div>
                </nav>

                {/* User section at bottom of sidebar */}
                <div className="mt-auto px-4 py-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                    <ThemeToggle />
                </div>
                <UserNav />
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col min-w-0 antialiased relative bg-[#fafafa] dark:bg-slate-950/50">
                {/* Mobile top bar */}
                <div className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 dark:text-gray-400"
                    >
                        <Menu className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-2">
                        <div className="flex items-center justify-center size-7 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10 2v7.31" /><path d="M14 9.3V1.99" /><path d="M8.5 2h7" /><path d="M14 9.3a6.5 6.5 0 1 1-4 0" /><line x1="5.52" x2="18.48" y1="16" y2="16" /></svg>
                        </div>
                        <span className="text-sm font-bold text-gray-900 dark:text-white">ReSearch AI</span>
                    </div>
                </div>
                {children}
            </main>
        </div>
    );
}
