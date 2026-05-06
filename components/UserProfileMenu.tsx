"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useDashboardStore } from "@/store/useDashboardStore";

export function UserProfileMenu() {
  const router = useRouter();
  const user = useDashboardStore((state) => state.user);
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);

    try {
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        await supabase.auth.signOut();
      }

      window.localStorage.removeItem("forgefit_mock_session");
      router.push("/auth");
      router.refresh();
    } catch (error) {
      console.error("Sign out failed", error);
      setIsSigningOut(false);
    }
  }

  return (
    <div className="relative" onBlur={() => window.setTimeout(() => setIsOpen(false), 120)}>
      <button
        className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] p-1 pr-4 text-left transition hover:border-orange-300/45 hover:bg-orange-500/10"
        onClick={() => setIsOpen((current) => !current)}
        type="button"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-200 text-sm font-black text-black">
          {user.initials}
        </div>
        <div className="hidden max-w-[11rem] sm:block">
          <p className="truncate text-sm font-bold text-white">{user.name}</p>
          <p className="truncate text-xs text-white/45">{user.email || user.plan}</p>
        </div>
        <span className={`hidden text-orange-200 transition sm:block ${isOpen ? "rotate-180" : ""}`}>v</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-[calc(100%+0.75rem)] z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-[1.75rem] border border-orange-300/25 bg-[#101010] p-3 shadow-orange">
          <div className="rounded-[1.35rem] border border-white/10 bg-black/35 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-200 text-base font-black text-black">
                {user.initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-black text-white">{user.name}</p>
                <p className="truncate text-sm font-semibold text-white/48">{user.email || "No email loaded"}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-white/34">Plan</p>
                <p className="mt-1 truncate text-sm font-black text-orange-100">{user.plan}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-white/34">Account</p>
                <p className="mt-1 text-sm font-black text-orange-100">Signed in</p>
              </div>
            </div>
          </div>

          <div className="mt-2 grid gap-2">
            <Link
              className="rounded-2xl px-4 py-3 text-sm font-black text-white/72 transition hover:bg-orange-500/12 hover:text-orange-100"
              href="/settings"
              onMouseDown={() => setIsOpen(false)}
            >
              Profile & Settings
            </Link>
            <Link
              className="rounded-2xl px-4 py-3 text-sm font-black text-white/72 transition hover:bg-orange-500/12 hover:text-orange-100"
              href="/progress"
              onMouseDown={() => setIsOpen(false)}
            >
              Progress Analytics
            </Link>
            <button
              className="rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-left text-sm font-black text-red-100 transition hover:border-red-300/40"
              disabled={isSigningOut}
              onMouseDown={(event) => event.preventDefault()}
              onClick={handleSignOut}
              type="button"
            >
              {isSigningOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
