"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function AuthStatus() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setReady(true);
      return;
    }

    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const logout = async () => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
  };

  if (!ready || !user) {
    return (
      <Link
        href="/login"
        className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800 hover:border-gray-950"
      >
        로그인
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-[120px] truncate text-sm font-medium text-gray-600 sm:inline">
        {user.email}
      </span>
      <button
        type="button"
        onClick={logout}
        className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800 hover:border-gray-950"
      >
        로그아웃
      </button>
    </div>
  );
}
