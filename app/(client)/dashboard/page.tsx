"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Wallet = {
  balance: string;
};

type Bid = {
  id: string;
  amount: string;
  status: string;
  auction?: {
    product?: {
      name: string;
    };
    status?: string;
  };
};

type Auction = {
  id: string;
  status: string;
  participationFee: string;
  minimumBid: string;
  maximumBid: string;
  product: {
    name: string;
    imageUrl?: string;
  };
};

type WinnerNotification = {
  id: string;
  winningAmount: string;
  announcedAt: string;
  notifiedAt: string;
  auction: {
    id: string;
    product: {
      name: string;
      imageUrl?: string;
    };
  };
};

export default function DashboardPage() {
  const router = useRouter();

  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [winnerNotifications, setWinnerNotifications] = useState<
    WinnerNotification[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [walletRes, bidsRes, auctionsRes, winnersRes] = await Promise.all([
          fetch("/api/wallet"),
          fetch("/api/my-bids"),
          fetch("/api/auctions"),
          fetch("/api/my-winners"),
        ]);

        if (
          walletRes.status === 401 ||
          bidsRes.status === 401 ||
          winnersRes.status === 401
        ) {
          router.push("/login");
          return;
        }

        if (
          !walletRes.ok ||
          !bidsRes.ok ||
          !auctionsRes.ok ||
          !winnersRes.ok
        ) {
          throw new Error("Unable to load dashboard information.");
        }

        const walletData = await walletRes.json();
        const bidsData = await bidsRes.json();
        const auctionsData = await auctionsRes.json();
        const winnersData = await winnersRes.json();

        setWallet(walletData.wallet ?? walletData);
        setBids(bidsData.bids ?? []);
        setAuctions(auctionsData.auctions ?? []);
        setWinnerNotifications(winnersData.winners ?? []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [router]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f5f6f8]">
        <p className="text-gray-500">Loading your dashboard...</p>
      </main>
    );
  }

  const liveAuctions = auctions.filter((auction) => auction.status === "LIVE");
  const acceptedBids = bids.filter((bid) => bid.status === "ACCEPTED").length;
  const recentBids = bids.slice(0, 4);
  const featuredAuctions = liveAuctions.length > 0 ? liveAuctions : auctions;
  const latestWinnerNotification = winnerNotifications[0];

  return (
    <main className="min-h-screen bg-[#f3f5f8]">
      <div className="mx-auto max-w-7xl px-5 py-8 md:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#101d35] via-[#172a49] to-[#263b5c] px-6 py-8 text-white shadow-xl md:px-10 md:py-10">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#d9ad55]/10 blur-3xl" />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#d9ad55]">
              Client Portal
            </p>
            <h1 className="mt-3 text-3xl font-black md:text-4xl">
              Welcome back
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-300 md:text-base">
              Track your bids, monitor your balance, and discover live auction opportunities.
            </p>
            <Link
              href="/auctions"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#d9ad55] px-5 py-3 text-sm font-bold text-[#101d35] transition hover:bg-[#e5c272]"
            >
              Explore Live Auctions <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-lg bg-red-50 text-red-700 p-4">
            {error}
          </div>
        )}

        {latestWinnerNotification && (
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-[#d9ad55]/50 bg-gradient-to-r from-[#fffaf0] to-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#101d35] text-xl text-[#d9ad55]">
                ★
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9a732c]">
                  Auction winner
                </p>
                <h2 className="mt-1 text-lg font-bold text-[#101d35]">
                  Congratulations — you won{" "}
                  {latestWinnerNotification.auction.product.name}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Winning bid:{" "}
                  {Number(latestWinnerNotification.winningAmount).toLocaleString(
                    "en-US",
                    {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }
                  )}{" "}
                  ETB
                </p>
              </div>
            </div>
            <Link
              href="/my-wins"
              className="whitespace-nowrap rounded-xl bg-[#101d35] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#203655]"
            >
              Celebrate Your Win →
            </Link>
          </div>
        )}

        <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#d9ad55]/30 bg-gradient-to-br from-[#fffaf0] to-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-widest text-[#9a732c]">
              Available Balance
            </p>
            <h2 className="mt-3 text-3xl font-black text-[#101d35]">
              {Number(wallet?.balance ?? 0).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-base text-gray-500">ETB</span>
            </h2>
            <p className="mt-3 text-xs text-gray-500">
              Funds available for participation
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Total Bids
            </p>
            <h2 className="mt-3 text-3xl font-black text-[#101d35]">
              {bids.length}
            </h2>
            <p className="mt-3 text-xs text-gray-500">
              Submitted auction bids
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Accepted Bids
            </p>
            <h2 className="mt-3 text-3xl font-black text-green-700">
              {acceptedBids}
            </h2>
            <p className="mt-3 text-xs text-gray-500">
              Successfully accepted bids
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Live Auctions
            </p>
            <h2 className="mt-3 text-3xl font-black text-[#b78b39]">
              {liveAuctions.length}
            </h2>
            <p className="mt-3 text-xs text-gray-500">
              Auctions open for bidding
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-7 xl:grid-cols-[1.15fr_0.85fr]">
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#101d35]">
                Recent bids
              </h2>
              <Link href="/my-bids" className="text-sm font-semibold text-[#b78b39]">
                View all →
              </Link>
            </div>

            {recentBids.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center">
                <p className="font-semibold text-[#101d35]">No bids yet</p>
                <p className="mt-2 text-sm text-gray-500">
                  Explore auctions and place your first bid.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentBids.map((bid) => (
                  <div
                    key={bid.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 bg-[#f8f9fb] p-4"
                  >
                    <div>
                      <p className="font-semibold text-[#101d35]">
                        {bid.auction?.product?.name ?? "Auction"}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        Bid amount: {bid.amount} ETB
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        bid.status === "ACCEPTED"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {bid.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#101d35]">
                Featured auctions
              </h2>
              <Link href="/auctions" className="text-sm font-semibold text-[#b78b39]">
                View all →
              </Link>
            </div>

            {featuredAuctions.length === 0 ? (
              <p className="text-sm text-gray-500">
                No auctions are available right now.
              </p>
            ) : (
              <div className="space-y-3">
                {featuredAuctions.slice(0, 4).map((auction) => (
                  <Link
                    key={auction.id}
                    href={`/auctions/${auction.id}`}
                    className="flex items-center gap-4 rounded-xl border border-gray-100 p-3 transition hover:border-[#d9ad55] hover:bg-[#fffaf0]"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                      {auction.product.imageUrl ? (
                        <img
                          src={auction.product.imageUrl}
                          alt={auction.product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xl">
                          📦
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-[#101d35]">
                        {auction.product.name}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Entry: {auction.participationFee} ETB
                      </p>
                    </div>
                    <span className="text-[#b78b39]">→</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}