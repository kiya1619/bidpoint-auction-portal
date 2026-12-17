"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Winner = {
  id: string;
  winningAmount: string | number;
  announcedAt: string;
  notifiedAt?: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
  auction: {
    id: string;
    status: string;
    resultStatus: string;
    endsAt: string;
    product: {
      id: string;
      name: string;
      imageUrl?: string | null;
    };
  };
};

const formatMoney = (value: string | number) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function AdminWinnersPage() {
  const [winners, setWinners] = useState<Winner[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [notifyingId, setNotifyingId] = useState("");
  const [notifyingAll, setNotifyingAll] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadWinners() {
    const response = await fetch("/api/admin/winners", {
      cache: "no-store",
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load auction winners.");
    }

    setWinners(data.winners || []);
  }

  useEffect(() => {
    let active = true;

    async function loadInitialWinners() {
      try {
        const response = await fetch("/api/admin/winners", {
          cache: "no-store",
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load auction winners.");
        }

        if (active) setWinners(data.winners || []);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load auction winners."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInitialWinners();

    return () => {
      active = false;
    };
  }, []);

  const filteredWinners = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return winners;

    return winners.filter((winner) =>
      [
        winner.user.name,
        winner.user.email,
        winner.user.phone,
        winner.auction.product.name,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [search, winners]);

  const pendingCount = winners.filter((winner) => !winner.notifiedAt).length;

  async function notifyWinner(winnerId: string) {
    setMessage("");
    setError("");
    setNotifyingId(winnerId);

    try {
      const response = await fetch(
        `/api/admin/winners/${encodeURIComponent(winnerId)}/notify`,
        { method: "POST" }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to notify this winner.");
      }

      setMessage(data.message || "Winner notified successfully.");
      await loadWinners();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to notify this winner."
      );
    } finally {
      setNotifyingId("");
    }
  }

  async function notifyAll() {
    setMessage("");
    setError("");
    setNotifyingAll(true);

    try {
      const response = await fetch("/api/admin/winners/notify", {
        method: "POST",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to notify winners.");
      }

      setMessage(data.message || "Winners notified successfully.");
      await loadWinners();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to notify winners."
      );
    } finally {
      setNotifyingAll(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9]">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-5 px-6 py-7 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9a732c]">
              Auction Results
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#101d35]">
              Auction Winners
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Review winning clients and send them an in-app result notification.
            </p>
          </div>
          <Link
            href="/admin"
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-[#101d35] transition hover:border-[#d9ad55] hover:bg-[#fffaf0]"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-6 py-8 lg:px-8">
        <div className="mb-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Auction winners
            </p>
            <p className="mt-3 text-3xl font-bold text-[#101d35]">
              {winners.length}
            </p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Awaiting notification
            </p>
            <p className="mt-3 text-3xl font-bold text-[#b78b39]">
              {pendingCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#d9ad55]/40 bg-[#fffaf0] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9a732c]">
              Notified winners
            </p>
            <p className="mt-3 text-3xl font-bold text-[#101d35]">
              {winners.length - pendingCount}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700"
          >
            {message}
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#101d35]">
                Winner list
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Notify clients so their winning result appears in their dashboard.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search winner or auction..."
                aria-label="Search auction winners"
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#d9ad55] focus:ring-2 focus:ring-[#d9ad55]/20 sm:w-72"
              />
              <button
                type="button"
                onClick={notifyAll}
                disabled={notifyingAll || pendingCount === 0}
                className="rounded-xl bg-[#101d35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#203655] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {notifyingAll
                  ? "Notifying..."
                  : pendingCount > 0
                    ? `Notify all (${pendingCount})`
                    : "All notified"}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-20 text-center text-sm text-gray-500">
              Loading auction winners...
            </div>
          ) : filteredWinners.length === 0 ? (
            <div className="py-20 text-center">
              <p className="font-semibold text-[#101d35]">
                No auction winners found
              </p>
              <p className="mt-2 text-sm text-gray-500">
                Closed auctions with a winning bid will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left">
                <thead>
                  <tr className="border-b border-gray-100 text-xs uppercase tracking-wider text-gray-400">
                    <th className="px-6 py-4">Auction / Product</th>
                    <th className="px-6 py-4">Winner</th>
                    <th className="px-6 py-4">Winning Amount</th>
                    <th className="px-6 py-4">Result Date</th>
                    <th className="px-6 py-4">Notification</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWinners.map((winner) => (
                    <tr
                      key={winner.id}
                      className="border-b border-gray-100 last:border-0 hover:bg-gray-50"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          {winner.auction.product.imageUrl ? (
                            <img
                              src={winner.auction.product.imageUrl}
                              alt=""
                              className="h-12 w-12 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-lg font-bold text-gray-400">
                              {winner.auction.product.name.charAt(0)}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-[#101d35]">
                              {winner.auction.product.name}
                            </p>
                            <p className="mt-1 text-xs text-gray-400">
                              Auction #{winner.auction.id.slice(-6)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <p className="font-semibold text-[#101d35]">
                          {winner.user.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {winner.user.email}
                        </p>
                      </td>
                      <td className="px-6 py-5">
                        <p className="font-bold text-[#101d35]">
                          {formatMoney(winner.winningAmount)} ETB
                        </p>
                      </td>
                      <td className="px-6 py-5 text-sm text-gray-500">
                        {new Date(winner.announcedAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-5">
                        {winner.notifiedAt ? (
                          <span className="inline-flex rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                            Notified
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-5 text-right">
                        <button
                          type="button"
                          onClick={() => notifyWinner(winner.id)}
                          disabled={
                            notifyingId === winner.id || Boolean(winner.notifiedAt)
                          }
                          className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-[#101d35] transition hover:border-[#d9ad55] hover:bg-[#fffaf0] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {notifyingId === winner.id
                            ? "Notifying..."
                            : winner.notifiedAt
                              ? "Notified"
                              : "Notify winner"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
