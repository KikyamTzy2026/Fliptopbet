"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AuthForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isRegister = mode === "register";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    const username = String(fd.get("username") ?? "").trim();

    if (isRegister && !/^[A-Za-z0-9_]{3,24}$/.test(username)) {
      setError("Username must be 3–24 characters: letters, numbers or underscore.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    const supabase = createClient();
    if (isRegister) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username }, emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      setBusy(false);
      if (error) return setError(error.message);
      if (data.session) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setNotice("Check your email and tap the confirmation link, then log in.");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setError(error.message);
      router.push(next);
      router.refresh();
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel mx-auto mt-4 max-w-md space-y-4 p-5">
      <h1 className="marker text-4xl text-flip-yellow">{isRegister ? "Join the card" : "Welcome back"}</h1>
      {isRegister && <p className="text-bone/70">New players start with 1,000 virtual points.</p>}
      {isRegister && (
        <div>
          <label className="label" htmlFor="username">Username</label>
          <input id="username" name="username" className="input" autoComplete="username" required />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="input" autoComplete={isRegister ? "new-password" : "current-password"} required minLength={8} />
      </div>
      {error && <p role="alert" className="rounded bg-flip-red/20 p-2 text-red-300">{error}</p>}
      {notice && <p role="status" className="rounded bg-moss/30 p-2 text-green-200">{notice}</p>}
      <button type="submit" disabled={busy} className="btn-red w-full">
        {busy ? "Please wait…" : isRegister ? "Create account" : "Log in"}
      </button>
      <p className="text-center text-sm text-bone/70">
        {isRegister ? (
          <>Already playing? <Link href="/login" className="text-flip-yellow underline">Log in</Link></>
        ) : (
          <>New here? <Link href="/register" className="text-flip-yellow underline">Create an account</Link></>
        )}
      </p>
    </form>
  );
}
