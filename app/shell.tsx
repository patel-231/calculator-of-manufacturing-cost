"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { db } from "@/lib/supabase";
import { registers } from "@/lib/registers";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<boolean>();
  const [error, setError] = useState("");
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_, s) => setUser(!!s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (user === undefined) return <p className="p-6">Loading…</p>;
  if (!user) return (
    <form className="mx-auto mt-24 max-w-xs space-y-3 p-4" onSubmit={async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const { error } = await db.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
      setError(error?.message ?? "");
    }}>
      <h1>Owner sign in</h1>
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" required />
      <button>Sign in</button>
      <p className="text-red-700">{error}</p>
    </form>
  );
  return (
    <div className="md:flex">
      <nav className="flex gap-4 overflow-x-auto border-b border-neutral-200 p-4 text-sm whitespace-nowrap md:min-h-screen md:w-56 md:flex-col md:border-r md:border-b-0">
        <Link href="/">Dashboard</Link>
        <Link href="/costing">Final costing</Link>
        {Object.entries(registers).map(([k, r]) => <Link key={k} href={`/r/${k}`}>{r.title}</Link>)}
        <button onClick={() => db.auth.signOut()}>Sign out</button>
      </nav>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
