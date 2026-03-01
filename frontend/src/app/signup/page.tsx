"use client";

import Link from "next/link";

export default function SignupPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 via-white to-violet-50/30 dark:from-slate-950 dark:via-slate-950 dark:to-violet-950/30 px-6">
      <div className="w-full max-w-md rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl shadow-gray-100/50 dark:shadow-slate-900/50">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">ReSearch AI</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
          Demo mode is enabled. Account signup is disabled for local hackathon run.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold transition-colors"
        >
          Continue to Dashboard
        </Link>
      </div>
    </div>
  );
}
