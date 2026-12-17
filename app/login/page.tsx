"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
  setError(data.message || "Invalid email or password.");
  return;
}

      router.push(data.user?.role === "ADMIN" ? "/admin" : "/dashboard");
      router.refresh();
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f6f8] flex items-center justify-center p-6">
      <div className="w-full max-w-5xl bg-white rounded-2xl shadow-xl overflow-hidden grid md:grid-cols-2">
        <section className="bg-[#101d35] text-white p-12 flex flex-col justify-between">
          <div>
            <Link href="/" className="text-2xl font-bold tracking-wide">
              BID<span className="text-[#d9ad55]">POINT</span>
            </Link>
            <div className="mt-24">
              <p className="text-[#d9ad55] uppercase tracking-[0.25em] text-sm font-semibold">
                Welcome back
              </p>
              <h1 className="text-4xl font-bold mt-4 leading-tight">
                Your next opportunity starts here.
              </h1>
              <p className="text-slate-300 mt-6 leading-7">
                Sign in to participate in auctions, manage your bids and
                follow your results.
              </p>
            </div>
          </div>
          <p className="text-slate-400 text-sm">
            A smarter way to participate in auctions.
          </p>
        </section>

        <section className="p-8 md:p-14 flex flex-col justify-center">
          <h2 className="text-3xl font-bold text-[#101d35]">Sign in</h2>
          <p className="text-gray-500 mt-2">
            Enter your account details to continue.
          </p>

          {searchParams.get("registered") === "true" && (
            <p className="mt-5 rounded-lg bg-green-50 text-green-700 p-3 text-sm">
              Account created successfully. You can now sign in.
            </p>
          )}

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#c69a45] focus:ring-2 focus:ring-[#c69a45]/20"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#c69a45] focus:ring-2 focus:ring-[#c69a45]/20"
              />
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 text-red-700 p-3 text-sm">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#c69a45] hover:bg-[#b78b39] disabled:opacity-60 text-white font-bold py-3 transition"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="text-center text-gray-500 mt-8 text-sm">
            Don't have an account?{" "}
            <Link href="/register" className="font-bold text-[#b78b39]">
              Create account

            </Link>
          </p><small>admin@gmail.com</small>
              admin@123
        </section>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-[#f5f6f8]">
          <p className="text-gray-500">Loading login...</p>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
