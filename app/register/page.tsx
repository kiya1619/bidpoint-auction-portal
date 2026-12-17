
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          phone: phone || undefined,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      router.push("/login?registered=true");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-[#111d32]">
      {/* Left branding panel */}
      <section className="relative hidden flex-1 flex-col justify-between overflow-hidden p-16 text-white lg:flex">
        <div className="absolute inset-0 bg-gradient-to-br from-[#172b49] via-[#111d32] to-[#080e19]" />

        <div className="relative z-10">
          <Link href="/" className="text-3xl font-black">
            BID<span className="text-[#d8b45e]">POINT</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="mb-5 font-bold uppercase tracking-[0.3em] text-[#d8b45e]">
            Welcome to BidPoint
          </p>

          <h1 className="text-6xl font-black leading-tight">
            Your next win starts here.
          </h1>

          <p className="mt-7 text-lg leading-8 text-gray-300">
            Join our auction community, discover exciting products,
            and compete through the lowest unique bid system.
          </p>

          <div className="mt-10 flex gap-4">
            <span className="rounded-full border border-white/20 px-5 py-2 text-sm">
              Secure accounts
            </span>
            <span className="rounded-full border border-white/20 px-5 py-2 text-sm">
              ETB wallet
            </span>
          </div>
        </div>

        <p className="relative z-10 text-sm text-gray-400">
          © 2026 BidPoint. All rights reserved.
        </p>
      </section>

      {/* Registration form */}
      <section className="flex flex-1 items-center justify-center bg-[#f8f8f6] px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link href="/" className="text-2xl font-black text-[#172033]">
              BID<span className="text-[#c69b42]">POINT</span>
            </Link>
          </div>

          <div className="mb-8">
            <p className="text-sm font-bold uppercase tracking-widest text-[#b18a3b]">
              Create your account
            </p>

            <h2 className="mt-3 text-3xl font-black text-[#172033]">
              Join BidPoint
            </h2>

            <p className="mt-3 text-gray-500">
              Enter your details to start participating in auctions.
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Full name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 outline-none transition focus:border-[#c69b42] focus:ring-2 focus:ring-[#c69b42]/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email address
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 outline-none transition focus:border-[#c69b42] focus:ring-2 focus:ring-[#c69b42]/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Phone number <span className="font-normal text-gray-400">(optional)</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09XXXXXXXX"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 outline-none transition focus:border-[#c69b42] focus:ring-2 focus:ring-[#c69b42]/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Password
              </label>
              <input
                required
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 outline-none transition focus:border-[#c69b42] focus:ring-2 focus:ring-[#c69b42]/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Confirm password
              </label>
              <input
                required
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter your password again"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 outline-none transition focus:border-[#c69b42] focus:ring-2 focus:ring-[#c69b42]/20"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#c69b42] py-4 font-bold text-white transition hover:bg-[#ad8435] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-bold text-[#a47d32] hover:underline"
            >
              Sign in
            </Link>
          </p>

          <p className="mt-8 text-center text-xs text-gray-400">
            By registering, you agree to the platform's terms and conditions.
          </p>
        </div>
      </section>
    </main>
  );
}
