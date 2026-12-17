"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Auction = {
  id: string;
  status: string;
  participationFee: string;
  minimumBid: string;
  maximumBid: string;
  startsAt: string;
  endsAt: string;
  bidCount: number;
  bidderCount: number;
  product: {
    name: string;
    description: string;
    imageUrl?: string | null;
    condition?: string | null;
  };
};

function AuctionCountdown({
  endsAt,
  status,
}: {
  endsAt: string;
  status: string;
}) {
  const [remaining, setRemaining] = useState<number | null>(
    status === "CLOSED" ? 0 : null
  );

  useEffect(() => {
    if (status === "CLOSED") return;

    const target = new Date(endsAt).getTime();
    if (!Number.isFinite(target)) return;

    const update = () =>
      setRemaining(Math.max(0, target - new Date().getTime()));
    const timeout = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 1000);

    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [endsAt, status]);

  if (status === "CLOSED" || remaining === 0) {
    return (
      <div className="rounded-xl bg-gray-100 px-4 py-3 text-center text-sm font-semibold text-gray-600">
        Auction ended
      </div>
    );
  }

  if (remaining === null) {
    return (
      <div className="rounded-xl bg-[#101d35] px-4 py-3 text-center text-sm text-white">
        Calculating end time...
      </div>
    );
  }

  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const timeParts = [
    { label: "Days", value: days },
    { label: "Hours", value: hours },
    { label: "Min", value: minutes },
    { label: "Sec", value: seconds },
  ];

  return (
    <div
      aria-live="polite"
      className="rounded-xl bg-gradient-to-r from-[#101d35] to-[#263b5c] p-4 text-white"
    >
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-widest text-[#d9ad55]">
          Ends in
        </p>
        <span className="flex items-center gap-2 text-xs text-gray-300">
          <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
          Live timer
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {timeParts.map((part) => (
          <div
            key={part.label}
            className="rounded-lg bg-white/10 px-1 py-2 text-center"
          >
            <p
              className={`text-lg font-black tabular-nums ${
                part.label === "Sec" ? "animate-pulse text-[#d9ad55]" : ""
              }`}
            >
              {String(part.value).padStart(2, "0")}
            </p>
            <p className="text-[10px] uppercase text-gray-400">{part.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AuctionsPage() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    async function loadAuctions() {
      try {
        const response = await fetch("/api/auctions");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load auctions.");
        }

        setAuctions(data.auctions ?? []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadAuctions();
  }, []);

  const filteredAuctions =
    filter === "ALL"
      ? auctions
      : auctions.filter((auction) => auction.status === filter);

  function formatDate(date: string) {
    return new Date(date).toLocaleString();
  }

  function statusStyle(status: string) {
    if (status === "LIVE") return "bg-green-100 text-green-700";
    if (status === "CLOSED") return "bg-gray-100 text-gray-600";
    if (status === "SCHEDULED" || status === "STARTING")
      return "bg-blue-100 text-blue-700";
    return "bg-gray-100 text-gray-600";
  }

  return (
    <main className="min-h-screen bg-[#f5f6f8]">
      <section className="bg-[#101d35] text-white px-6 py-16">
        <div className="max-w-7xl mx-auto">
          <p className="text-[#d9ad55] uppercase tracking-[0.25em] text-sm font-semibold">
            Discover opportunities
          </p>
          <h1 className="text-4xl md:text-5xl font-bold mt-4">
            Explore Auctions
          </h1>
          <p className="text-gray-300 mt-4 max-w-2xl">
            Discover exclusive products, participate in auctions and make
            your winning bid.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-[#101d35]">
              Available Auctions
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              {auctions.length} auctions listed
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {["ALL", "LIVE", "SCHEDULED", "CLOSED"].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition ${
                  filter === item
                    ? "bg-[#101d35] text-white"
                    : "bg-white text-gray-600 border border-gray-200 hover:border-[#c69a45]"
                }`}
              >
                {item === "ALL" ? "All Auctions" : item}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div className="text-center py-20 text-gray-500">
            Loading auctions...
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-700 p-5 rounded-xl">
            {error}
          </div>
        )}

        {!loading && !error && filteredAuctions.length === 0 && (
          <div className="bg-white rounded-2xl p-16 text-center shadow-sm">
            <h3 className="text-xl font-bold text-[#101d35]">
              No auctions found
            </h3>
            <p className="text-gray-500 mt-2">
              There are currently no auctions in this category.
            </p>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredAuctions.map((auction) => (
            <article
              key={auction.id}
              className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:-translate-y-1 hover:shadow-xl transition-all duration-300 border border-gray-100"
            >
              <div className="relative h-56 bg-gray-100">
                {auction.product.imageUrl ? (
                  <img
                    src={auction.product.imageUrl}
                    alt={auction.product.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    No product image
                  </div>
                )}

                <span
                  className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold ${statusStyle(
                    auction.status
                  )}`}
                >
                  {auction.status}
                </span>

                <span className="absolute top-4 right-4 flex items-center gap-2 rounded-full bg-[#101d35]/90 px-3 py-1 text-xs font-bold text-white shadow-lg">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#d9ad55]" />
                  {auction.bidderCount}{" "}
                  {auction.bidderCount === 1 ? "person" : "people"} bidding
                </span>
              </div>

              <div className="p-6">
                <h3 className="text-xl font-bold text-[#101d35]">
                  {auction.product.name}
                </h3>

                <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                  {auction.product.description}
                </p>

                {auction.product.condition && (
                  <p className="text-xs text-gray-400 mt-2">
                    Condition: {auction.product.condition}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-4 mt-6">
                  <div className="bg-[#f5f6f8] rounded-lg p-3">
                    <p className="text-xs text-gray-500">Participation fee</p>
                    <p className="font-bold text-[#101d35] mt-1">
                      {auction.participationFee} ETB
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-[#101d35] to-[#263b5c] rounded-lg p-3 text-white">
                    <p className="text-xs text-gray-300">People bidding</p>
                    <p className="flex items-center gap-2 text-2xl font-black mt-1">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#d9ad55]" />
                      {auction.bidderCount}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-xs text-gray-500">Allowed bid range</p>
                  <p className="font-semibold text-[#101d35] mt-1">
                    {auction.minimumBid} – {auction.maximumBid} ETB
                  </p>
                </div>

                <div className="border-t border-gray-100 mt-5 pt-4">
                  <AuctionCountdown
                    endsAt={auction.endsAt}
                    status={auction.status}
                  />
                  <p className="text-xs text-gray-400">
                    Auction end: {formatDate(auction.endsAt)}
                  </p>

                  <Link
                    href={`/auctions/${auction.id}`}
                    className="block text-center bg-[#c69a45] hover:bg-[#b78b39] text-white font-bold rounded-lg py-3 mt-4 transition"
                  >
                    View Auction
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}