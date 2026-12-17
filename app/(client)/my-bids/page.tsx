
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Bid = {
  id: string;
  amount: string;
  status: string;
  createdAt: string;
  auction: {
    id: string;
    status: string;
    resultStatus?: string;
    product: {
      name: string;
      imageUrl?: string | null;
    };
  };
};

export default function MyBidsPage() {
  const router = useRouter();

  const [bids, setBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadBids() {
      try {
        const response = await fetch("/api/my-bids");
        const data = await response.json();

        if (response.status === 401 || response.status === 403) {
          router.push("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to load your bids.");
        }

        setBids(data.bids ?? []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadBids();
  }, [router]);

  const totalBids = bids.length;
  const acceptedBids = bids.filter(
    (bid) => bid.status === "ACCEPTED"
  ).length;
  const invalidBids = bids.filter(
    (bid) => bid.status === "INVALID_DUPLICATE"
  ).length;

  return (
    <main className="min-h-screen bg-[#f5f6f8]">
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div>
          <p className="text-sm font-semibold text-[#b78b39] uppercase tracking-widest">
            Participation history
          </p>
          <h1 className="text-3xl font-bold text-[#101d35] mt-2">
            My Bids
          </h1>
          <p className="text-gray-500 mt-2">
            Track all your submitted bids and auction activity.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-5 mt-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <p className="text-sm text-gray-500">Total bids</p>
            <p className="text-3xl font-bold text-[#101d35] mt-2">
              {totalBids}
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <p className="text-sm text-gray-500">Accepted bids</p>
            <p className="text-3xl font-bold text-green-700 mt-2">
              {acceptedBids}
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <p className="text-sm text-gray-500">Duplicate bids</p>
            <p className="text-3xl font-bold text-red-600 mt-2">
              {invalidBids}
            </p>
          </div>
        </div>

        <section className="bg-white rounded-2xl shadow-sm mt-8 overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-xl font-bold text-[#101d35]">
              Bid history
            </h2>
          </div>

          {loading ? (
            <div className="p-12 text-center text-gray-500">
              Loading your bids...
            </div>
          ) : error ? (
            <div className="p-6 text-red-600">{error}</div>
          ) : bids.length === 0 ? (
            <div className="p-16 text-center">
              <h3 className="text-xl font-bold text-[#101d35]">
                No bids yet
              </h3>
              <p className="text-gray-500 mt-2">
                Explore available auctions and submit your first bid.
              </p>
              <Link
                href="/auctions"
                className="inline-block mt-6 bg-[#c69a45] text-white font-bold px-7 py-3 rounded-lg"
              >
                Explore Auctions
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="p-5">Product</th>
                    <th className="p-5">Bid amount</th>
                    <th className="p-5">Bid status</th>
                    <th className="p-5">Auction</th>
                    <th className="p-5">Submitted</th>
                    <th className="p-5">Details</th>
                  </tr>
                </thead>

                <tbody>
                  {bids.map((bid) => (
                    <tr key={bid.id} className="border-t border-gray-100">
                      <td className="p-5">
                        <p className="font-semibold text-[#101d35]">
                          {bid.auction?.product?.name ?? "Auction"}
                        </p>
                      </td>

                      <td className="p-5 font-semibold text-[#101d35]">
                        {bid.amount} ETB
                      </td>

                      <td className="p-5">
                        <span
                          className={`text-xs font-bold px-3 py-1 rounded-full ${
                            bid.status === "ACCEPTED"
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {bid.status}
                        </span>
                      </td>

                      <td className="p-5 text-sm text-gray-600">
                        {bid.auction?.status ?? "Unknown"}
                      </td>

                      <td className="p-5 text-sm text-gray-500">
                        {new Date(bid.createdAt).toLocaleString()}
                      </td>

                      <td className="p-5">
                        <Link
                          href={`/auctions/${bid.auction.id}`}
                          className="text-[#b78b39] font-semibold text-sm"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
