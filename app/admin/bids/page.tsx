
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Bid = {
  id: string;
  amount: string | number;
  status: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
  auction: {
    id: string;
    status: string;
    participationFee: string | number;
    product: {
      name: string;
    };
  };
  feeTransaction?: {
    amount: string | number;
    type: string;
  } | null;
};

export default function AdminBidsPage() {
  const [bids, setBids] = useState<Bid[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadBids() {
      try {
        const response = await fetch("/api/admin/bids", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to retrieve bids.");
        }

        setBids(data.bids || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadBids();
  }, []);

  const filteredBids = useMemo(() => {
    return bids.filter((bid) => {
      const term = search.toLowerCase();

      const matchesSearch = [
        bid.user.name,
        bid.user.email,
        bid.user.phone,
        bid.auction.product.name,
        bid.id,
        bid.amount,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));

      const matchesStatus =
        statusFilter === "ALL" || bid.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [bids, search, statusFilter]);

  const acceptedBids = bids.filter(
    (bid) => bid.status === "ACCEPTED"
  ).length;

  const invalidBids = bids.filter(
    (bid) => bid.status !== "ACCEPTED"
  ).length;

  const totalFees = bids.reduce(
    (sum, bid) => sum + Number(bid.feeTransaction?.amount || 0),
    0
  );

  function money(value: string | number) {
    return Number(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  return (
    <div className="min-h-screen bg-[#f5f6fa]">
      <header className="bg-[#101d35] px-6 py-5 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <p className="text-sm font-semibold tracking-[3px] text-[#d9ad55]">
              BIDPOINT
            </p>
            <h1 className="mt-1 text-2xl font-bold">
              Bid Monitoring
            </h1>
          </div>

          <Link
            href="/admin"
            className="rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-7 px-6 py-8">
        <div className="grid gap-5 md:grid-cols-4">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Total Bids</p>
            <h2 className="mt-2 text-3xl font-bold text-[#101d35]">
              {bids.length}
            </h2>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Accepted Bids</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {acceptedBids}
            </h2>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Other Bid Statuses</p>
            <h2 className="mt-2 text-3xl font-bold text-red-600">
              {invalidBids}
            </h2>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Recorded Bid Fees</p>
            <h2 className="mt-2 text-2xl font-bold text-[#101d35]">
              {money(totalFees)}{" "}
              <span className="text-sm text-gray-500">ETB</span>
            </h2>
          </div>
        </div>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-[#101d35]">
              All Submitted Bids
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Administrative view of client bids and auction activity.
            </p>
          </div>

          <div className="mb-6 flex flex-col gap-3 md:flex-row">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, email, product or bid amount..."
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#d9ad55]"
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#d9ad55]"
            >
              <option value="ALL">All statuses</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="INVALID_DUPLICATE">Duplicate</option>
              <option value="INVALID">Invalid</option>
            </select>
          </div>

          {loading ? (
            <div className="py-16 text-center text-gray-500">
              Loading bid records...
            </div>
          ) : error ? (
            <div className="rounded-xl bg-red-50 p-5 text-sm text-red-700">
              {error}
            </div>
          ) : filteredBids.length === 0 ? (
            <div className="py-16 text-center text-gray-500">
              No matching bids found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead>
                  <tr className="border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500">
                    <th className="px-4 py-4">Client</th>
                    <th className="px-4 py-4">Product / Auction</th>
                    <th className="px-4 py-4">Bid Amount</th>
                    <th className="px-4 py-4">Participation Fee</th>
                    <th className="px-4 py-4">Bid Status</th>
                    <th className="px-4 py-4">Submitted</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredBids.map((bid) => (
                    <tr
                      key={bid.id}
                      className="border-b border-gray-50 transition hover:bg-gray-50"
                    >
                      <td className="px-4 py-5">
                        <p className="font-semibold text-[#101d35]">
                          {bid.user.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {bid.user.email}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {bid.user.phone || "No phone"}
                        </p>
                      </td>

                      <td className="px-4 py-5">
                        <p className="font-semibold text-[#101d35]">
                          {bid.auction.product.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          Auction: {bid.auction.id.slice(-8)}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {bid.auction.status}
                        </p>
                      </td>

                      <td className="px-4 py-5">
                        <p className="font-bold text-[#101d35]">
                          {money(bid.amount)} ETB
                        </p>
                      </td>

                      <td className="px-4 py-5 text-sm text-gray-600">
                        {money(bid.feeTransaction?.amount || 0)} ETB
                      </td>

                      <td className="px-4 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            bid.status === "ACCEPTED"
                              ? "bg-green-50 text-green-700"
                              : bid.status === "DUPLICATE"
                                ? "bg-orange-50 text-orange-700"
                                : "bg-red-50 text-red-700"
                          }`}
                        >
                          {bid.status}
                        </span>
                      </td>

                      <td className="px-4 py-5 text-sm text-gray-500">
                        {new Date(bid.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-5 text-sm text-gray-500">
            Showing {filteredBids.length} of {bids.length} bid records
          </div>
        </section>
      </main>
    </div>
  );
}
