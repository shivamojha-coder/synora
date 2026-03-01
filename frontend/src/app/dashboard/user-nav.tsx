"use client";

import { UserButton, useUser, SignInButton } from "@clerk/nextjs";

export function UserNav() {
  const { isLoaded, user } = useUser();

  if (!isLoaded) {
    return (
      <div className="p-4 border-t border-gray-100 dark:border-slate-800/60 animate-pulse">
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-full bg-gray-200 dark:bg-slate-700"></div>
          <div className="flex-1 space-y-2">
            <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-24"></div>
            <div className="h-2 bg-gray-200 dark:bg-slate-700 rounded w-32"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-4 border-t border-gray-100 dark:border-slate-800/60 flex items-center justify-center">
        <SignInButton mode="modal">
          <button className="custom-signin-btn text-white w-full">
            <span className="button-content whitespace-nowrap">Sign In</span>
          </button>
        </SignInButton>
      </div>
    );
  }

  return (
    <div className="p-4 border-t border-gray-100 dark:border-slate-800/60 flex items-center justify-between">
      <div className="flex items-center gap-3 overflow-hidden">
        <div className="shrink-0">
          <UserButton afterSignOutUrl="/" appearance={{ elements: { userButtonAvatarBox: "size-8" } }} />
        </div>
        <div className="flex-1 min-w-0 pr-2">
          <p className="text-[13px] font-semibold text-gray-900 dark:text-slate-100 truncate">
            {user.fullName || user.firstName || "User"}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate">
            {user.primaryEmailAddress?.emailAddress}
          </p>
        </div>
      </div>
    </div>
  );
}
