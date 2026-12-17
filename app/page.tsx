
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Auction = {
  id: string;
  participationFee: string;
  minimumBid: string;
  maximumBid: string;
  status: string;
  endsAt: string;
  product: {
    name: string;
    description: string;
    imageUrl: string | null;
    condition: string | null;
  };
};

export default function Home() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentYear, setCurrentYear] = useState<number | null>(null);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());

    async function loadAuctions() {
      try {
        const response = await fetch("/api/auctions");
        const data = await response.json();

        if (data.success) {
          setAuctions(data.auctions);
        }
      } catch (error) {
        console.error("Failed to load auctions:", error);
      } finally {
        setLoading(false);
      }
    }

    loadAuctions();
  }, []);

  return (
    <main className="min-h-screen bg-[#f8f8f6] text-[#172033]">
      {/* Navigation */}
      <nav className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-2xl font-black tracking-tight">
            BID<span className="text-[#c69b42]">POINT</span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-medium md:flex">
            <Link href="/" className="hover:text-[#c69b42]">Home</Link>
            <a href="#auctions" className="hover:text-[#c69b42]">Auctions</a>
            <a href="#how-it-works" className="hover:text-[#c69b42]">How it works</a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden rounded-lg px-4 py-2 text-sm font-semibold hover:bg-gray-100 sm:block"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-[#c69b42] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#ad8435]"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#111d32]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-24 md:grid-cols-2 md:py-32">
          <div>
            <p className="mb-5 text-sm font-bold uppercase tracking-[0.25em] text-[#d8b45e]">
              A smarter way to win
            </p>

            <h1 className="max-w-xl text-5xl font-black leading-tight text-white md:text-6xl">
              Every bid is a
              <span className="text-[#d8b45e]"> new chance.</span>
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-gray-300">
              Discover exciting products, place your bids, and compete for
              the lowest unique bid. Your next win could be just one bid away.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#auctions"
                className="rounded-lg bg-[#c69b42] px-7 py-4 font-bold text-white transition hover:bg-[#ad8435]"
              >
                Explore Auctions
              </a>

              <Link
                href="/register"
                className="rounded-lg border border-gray-500 px-7 py-4 font-bold text-white transition hover:bg-white/10"
              >
                Create Account
              </Link>
            </div>

            <div className="mt-12 flex gap-10">
              <div>
                <p className="text-3xl font-black text-white">24/7</p>
                <p className="mt-1 text-sm text-gray-400">Online access</p>
              </div>
              <div>
                <p className="text-3xl font-black text-white">ETB</p>
                <p className="mt-1 text-sm text-gray-400">Local currency</p>
              </div>
              <div>
                <p className="text-3xl font-black text-white">Fair</p>
                <p className="mt-1 text-sm text-gray-400">Unique bid rules</p>
              </div>
            </div>
          </div>

          <div className="relative hidden md:block">
            <div className="absolute -inset-6 rounded-full bg-[#c69b42]/10 blur-3xl" />
            <div className="relative rounded-3xl border border-white/10 bg-white/5 p-5 shadow-2xl backdrop-blur">
              <div className="rounded-2xl bg-[#1c2b43] p-8">
                <p className="text-sm font-semibold uppercase tracking-widest text-[#d8b45e]">
                  The excitement starts here
                </p>
                <div className="my-8 flex h-52 items-center justify-center rounded-xl bg-gradient-to-br from-[#33445d] to-[#111d32]">
                  <span className="text-8xl">🏆</span>
                </div>
                <h2 className="text-2xl font-bold text-white">
                  Find your next win
                </h2>
                <p className="mt-2 text-gray-400">
                  Browse live auctions and discover something special.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Auctions */}
      <section id="auctions" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-[#b18a3b]">
              Don't miss out
            </p>
            <h2 className="mt-2 text-3xl font-black md:text-4xl">
              Live Auctions
            </h2>
            <p className="mt-3 text-gray-500">
              Explore products currently available for bidding.
            </p>
          </div>
          <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-bold text-green-700">
            ● Live marketplace
          </span>
        </div>

        {loading ? (
          <p className="py-16 text-center text-gray-500">
            Loading available auctions...
          </p>
        ) : auctions.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white py-16 text-center">
            <div className="text-5xl">🔨</div>
            <h3 className="mt-5 text-xl font-bold">No auctions available</h3>
            <p className="mt-2 text-gray-500">
              New auctions will appear here when available.
            </p>
          </div>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {auctions.map((auction) => (
              <article
                key={auction.id}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative flex h-56 items-center justify-center bg-gray-100">
                  {auction.product.imageUrl ? (
                    <div
                      className="h-full w-full bg-contain bg-center bg-no-repeat"
                      style={{
                        backgroundImage: `url("${auction.product.imageUrl}")`,
                      }}
                    />
                  ) : (
                    <span className="text-6xl">📦</span>
                  )}

                  <span className="absolute left-4 top-4 rounded-full bg-green-600 px-3 py-1 text-xs font-bold text-white">
                    {auction.status}
                  </span>
                </div>

                <div className="p-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#b18a3b]">
                    {auction.product.condition || "Auction product"}
                  </p>

                  <h3 className="mt-2 text-xl font-bold">
                    {auction.product.name}
                  </h3>

                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-500">
                    {auction.product.description}
                  </p>

                  <div className="my-5 grid grid-cols-2 gap-3 border-y border-gray-100 py-4">
                    <div>
                      <p className="text-xs text-gray-400">Bid range</p>
                      <p className="mt-1 font-bold">
                        {auction.minimumBid} - {auction.maximumBid} ETB
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Entry fee</p>
                      <p className="mt-1 font-bold">
                        {auction.participationFee} ETB
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/auctions/${auction.id}`}
                    className="block rounded-lg bg-[#111d32] px-5 py-3 text-center font-bold text-white transition hover:bg-[#263b5c]"
                  >
                    View Auction
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-[#b18a3b]">
              Simple process
            </p>
            <h2 className="mt-3 text-3xl font-black">
              How It Works
            </h2>
          </div>

          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {[
              {
                number: "01",
                title: "Create an account",
                description: "Register and access your personal auction wallet.",
              },
              {
                number: "02",
                title: "Place your bid",
                description: "Choose an amount within the auction's bid range.",
              },
              {
                number: "03",
                title: "Win with uniqueness",
                description: "The lowest amount submitted exactly once wins.",
              },
            ].map((step) => (
              <div key={step.number} className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#111d32] text-xl font-black text-[#d8b45e]">
                  {step.number}
                </div>
                <h3 className="mt-5 text-xl font-bold">{step.title}</h3>
                <p className="mx-auto mt-3 max-w-xs leading-7 text-gray-500">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#111d32] px-6 py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 sm:flex-row">
          <div>
            <p className="text-2xl font-black">
              BID<span className="text-[#d8b45e]">POINT</span>
            </p>
            <p className="mt-2 text-sm text-gray-400">
              A smarter way to participate in auctions.
            </p>
          </div>
          <p className="self-end text-sm text-gray-400">
            © {currentYear ?? ""} BidPoint. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
