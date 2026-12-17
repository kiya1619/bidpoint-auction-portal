
"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

type Auction = {
  id: string;
  status: string;
  participationFee: string;
  minimumBid: string;
  maximumBid: string;
  startsAt: string;
  endsAt: string;
  bidCount: number;
  product: {
    name: string;
    description: string;
    imageUrl?: string | null;
    condition?: string | null;
  };
};

function AuctionCountdown({ auction }: { auction: Auction }) {
  const isClosed = auction.status === "CLOSED";
  const [remaining, setRemaining] = useState<number | null>(
    isClosed ? 0 : null
  );
  const target =
    auction.status === "SCHEDULED" || auction.status === "STARTING"
      ? auction.startsAt
      : auction.endsAt;

  useEffect(() => {
    if (isClosed) return;

    const targetTime = new Date(target).getTime();

    if (!Number.isFinite(targetTime)) return;

    const update = () =>
      setRemaining(Math.max(0, targetTime - new Date().getTime()));
    const timeout = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 1000);

    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [isClosed, target]);

  if (isClosed || remaining === 0) {
    return (
      <div className="rounded-2xl bg-gray-100 px-5 py-6 text-center">
        <p className="text-sm font-bold text-gray-600">Auction ended</p>
      </div>
    );
  }

  if (remaining === null) {
    return (
      <div className="rounded-2xl bg-[#101d35] px-5 py-6 text-center text-sm text-white">
        Calculating countdown...
      </div>
    );
  }

  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const isStarting =
    auction.status === "SCHEDULED" || auction.status === "STARTING";

  const timeParts = [
    { label: "Days", value: days },
    { label: "Hours", value: hours },
    { label: "Min", value: minutes },
    { label: "Sec", value: seconds },
  ];

  return (
    <div
      aria-live="polite"
      className="rounded-2xl bg-gradient-to-r from-[#101d35] to-[#263b5c] p-5 text-white shadow-lg"
    >
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-widest text-[#d9ad55]">
          {isStarting ? "Starts in" : "Ends in"}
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
            className="rounded-xl bg-white/10 px-1 py-3 text-center"
          >
            <p
              className={`text-xl font-black tabular-nums ${
                part.label === "Sec" ? "animate-pulse text-[#d9ad55]" : ""
              }`}
            >
              {String(part.value).padStart(2, "0")}
            </p>
            <p className="mt-1 text-[10px] uppercase text-gray-400">
              {part.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AuctionDetailsContent() {
  const params = useParams();
  const router = useRouter();
  const auctionId = params.id as string;

  const [auction, setAuction] = useState<Auction | null>(null);
  const [balance, setBalance] = useState("0.00");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDetails() {
      try {
        const [auctionRes, walletRes] = await Promise.all([
          fetch("/api/auctions"),
          fetch("/api/wallet"),
        ]);

        if (walletRes.status === 401) {
          router.push("/login");
          return;
        }

        const auctionData = await auctionRes.json();
        const walletData = await walletRes.json();

        if (!auctionRes.ok) {
          throw new Error("Unable to load auction details.");
        }

        const found = (auctionData.auctions ?? []).find(
          (item: Auction) => item.id === auctionId
        );

        if (!found) {
          throw new Error("Auction not found.");
        }

        setAuction(found);
        setBalance(walletData.wallet?.balance ?? walletData.balance ?? "0.00");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load this auction."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDetails();
  }, [auctionId, router]);

  async function submitBid(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!auction) return;

    if (auction.status === "CLOSED") {
      setError("This auction is closed.");
      return;
    }

    const bidAmount = Number(amount);
    const minimum = Number(auction.minimumBid);
    const maximum = Number(auction.maximumBid);

    if (!/^\d+(\.\d{1,2})?$/.test(amount) || !Number.isFinite(bidAmount)) {
      setError("Enter a valid bid amount with up to two decimal places.");
      return;
    }

    if (bidAmount < minimum || bidAmount > maximum) {
      setError(`Your bid must be between ${minimum} and ${maximum} ETB.`);
      return;
    }

    if (Number(balance) < Number(auction.participationFee)) {
      setError("Your wallet balance is insufficient. Please contact the administrator.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`/api/auctions/${auctionId}/bids`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Bid submission failed.");
      }

      setBalance(data.remainingBalance ?? balance);
setMessage(
  `Your bid of ${bidAmount.toFixed(2)} ETB was submitted successfully.`
);
setAmount("");

      setAuction((current) =>
        current
          ? { ...current, bidCount: current.bidCount + 1 }
          : current
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit your bid."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f5f6f8]">
        <p className="text-gray-500">Loading auction...</p>
      </main>
    );
  }

  if (!auction) {
    return (
      <main className="min-h-screen bg-[#f5f6f8] p-10 text-center">
        <h1 className="text-2xl font-bold text-[#101d35]">
          Auction unavailable
        </h1>
        <p className="text-red-600 mt-3">{error}</p>
        <Link href="/auctions" className="text-[#b78b39] mt-5 inline-block">
          Back to auctions
        </Link>
      </main>
    );
  }

  const isLive = auction.status === "LIVE";
  const isClosed = auction.status === "CLOSED";

  return (
    <main className="min-h-screen bg-[#f5f6f8]">
      <div className="max-w-7xl mx-auto px-6 py-10">
        <Link
          href="/auctions"
          className="text-sm text-[#b78b39] font-semibold"
        >
          ← Back to auctions
        </Link>

        {error && (
          <div className="bg-red-50 text-red-700 rounded-xl p-4 mt-6">
            {error}
          </div>
        )}

        <div className="grid lg:grid-cols-5 gap-8 mt-7">
          <div className="lg:col-start-4 lg:col-span-2 lg:row-start-1">
            <AuctionCountdown auction={auction} />
          </div>

          <section className="lg:col-span-3 lg:row-span-2 bg-white rounded-2xl overflow-hidden shadow-sm">
            <div className="h-80 md:h-[430px] bg-gray-100">
              {auction.product.imageUrl ? (
                <img
                  src={auction.product.imageUrl}
                  alt={auction.product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="h-full flex items-center justify-center text-gray-400">
                  No product image available
                </div>
              )}
            </div>

            <div className="p-8">
              <span className="text-xs font-bold uppercase tracking-wider text-[#b78b39]">
                {auction.status} AUCTION
              </span>

              <h1 className="text-3xl font-bold text-[#101d35] mt-3">
                {auction.product.name}
              </h1>

              {auction.product.condition && (
                <p className="text-sm text-gray-500 mt-2">
                  Condition: {auction.product.condition}
                </p>
              )}

              <p className="text-gray-600 leading-7 mt-6">
                {auction.product.description}
              </p>

              <div className="grid sm:grid-cols-2 gap-4 mt-8">
                <div className="bg-[#f5f6f8] rounded-xl p-5">
                  <p className="text-sm text-gray-500">Minimum bid</p>
                  <p className="text-xl font-bold text-[#101d35] mt-2">
                    {auction.minimumBid} ETB
                  </p>
                </div>

                <div className="bg-[#f5f6f8] rounded-xl p-5">
                  <p className="text-sm text-gray-500">Maximum bid</p>
                  <p className="text-xl font-bold text-[#101d35] mt-2">
                    {auction.maximumBid} ETB
                  </p>
                </div>

                <div className="bg-[#f5f6f8] rounded-xl p-5">
                  <p className="text-sm text-gray-500">Total bids</p>
                  <p className="text-xl font-bold text-[#101d35] mt-2">
                    {auction.bidCount}
                  </p>
                </div>

                <div className="bg-[#f5f6f8] rounded-xl p-5">
                  <p className="text-sm text-gray-500">Participation fee</p>
                  <p className="text-xl font-bold text-[#101d35] mt-2">
                    {auction.participationFee} ETB
                  </p>
                </div>
              </div>

              <div className="border-t mt-8 pt-6 text-sm text-gray-500 space-y-2">
                <p>
                  Starts: {new Date(auction.startsAt).toLocaleString()}
                </p>
                <p>
                  Ends: {new Date(auction.endsAt).toLocaleString()}
                </p>
              </div>
            </div>
          </section>

          <aside className="lg:col-start-4 lg:col-span-2 lg:row-start-2 space-y-6">
            <div className="bg-[#101d35] text-white rounded-2xl p-7">
              <p className="text-gray-300 text-sm">Your wallet balance</p>
              <h2 className="text-3xl font-bold mt-3">
                {balance} ETB
              </h2>
              <p className="text-gray-400 text-sm mt-3">
                Your participation fee is deducted when a bid is accepted.
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-7">
              {isClosed ? (
                <div className="py-4 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl text-red-600">
                    ×
                  </div>
                  <h2 className="mt-5 text-2xl font-bold text-[#101d35]">
                    This auction is closed
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-gray-500">
                    Bidding has ended for this auction. You can no longer place
                    a bid.
                  </p>
                  <Link
                    href="/auctions"
                    className="mt-6 inline-flex rounded-lg bg-[#101d35] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#203655]"
                  >
                    Browse Other Auctions
                  </Link>
                </div>
              ) : (
                <>
                  <h2 className="text-2xl font-bold text-[#101d35]">
                    Place Your Bid
                  </h2>

                  <p className="text-sm text-gray-500 mt-2">
                    Enter an amount between {auction.minimumBid} and{" "}
                    {auction.maximumBid} ETB.
                  </p>

                  {message && (
                    <div className="bg-green-50 text-green-700 rounded-lg p-4 mt-5 text-sm">
                      {message}
                      <Link href="/my-bids" className="block font-bold mt-2">
                        View my bids →
                      </Link>
                    </div>
                  )}

                  <form onSubmit={submitBid} className="mt-7 space-y-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Your bid amount (ETB)
                      </label>
                      <input
                        type="number"
                        min={auction.minimumBid}
                        max={auction.maximumBid}
                        step="0.01"
                        required
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="Example: 1.25"
                        disabled={!isLive || submitting}
                        className="w-full border border-gray-300 rounded-lg px-4 py-4 text-lg outline-none focus:border-[#c69a45]"
                      />
                    </div>

                    <div className="bg-amber-50 rounded-lg p-4 text-sm text-amber-800">
                      Each accepted bid costs {auction.participationFee} ETB
                      from your wallet. Submitted bids cannot be edited.
                    </div>

                    <button
                      type="submit"
                      disabled={!isLive || submitting}
                      className="w-full bg-[#c69a45] hover:bg-[#b78b39] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-4 rounded-lg transition"
                    >
                      {submitting
                        ? "Submitting bid..."
                        : isLive
                          ? "Submit Bid"
                          : "Auction Not Open"}
                    </button>
                  </form>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default function AuctionDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-[#f5f6f8]">
          <p className="text-gray-500">Loading auction...</p>
        </main>
      }
    >
      <AuctionDetailsContent />
    </Suspense>
  );
}
