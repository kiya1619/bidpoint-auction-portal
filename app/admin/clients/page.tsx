
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Client = {
  id: string;
  name?: string;
  fullName?: string;
  email: string;
  phone?: string;
  createdAt?: string;
  wallet?: {
    balance: string | number;
  };
};

export default function AdminClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadClients() {
      try {
        const response = await fetch("/api/admin/clients", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load clients.");
        }

        setClients(data.clients || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadClients();
  }, []);

  const filteredClients = useMemo(() => {
    const term = search.toLowerCase();

    return clients.filter((client) =>
      [
        client.name,
        client.fullName,
        client.email,
        client.phone,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [clients, search]);

  const totalBalance = clients.reduce(
    (total, client) => total + Number(client.wallet?.balance || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#f5f6fa]">
      <header className="bg-[#101d35] px-6 py-5 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <p className="text-sm font-semibold tracking-[3px] text-[#d9ad55]">
              BIDPOINT
            </p>
            <h1 className="mt-1 text-2xl font-bold">Client Management</h1>
          </div>

          <Link
            href="/admin"
            className="rounded-lg border border-white/20 px-4 py-2 text-sm transition hover:bg-white/10"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Total Clients</p>
            <h2 className="mt-2 text-3xl font-bold text-[#101d35]">
              {clients.length}
            </h2>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Total Client Balance</p>
            <h2 className="mt-2 text-3xl font-bold text-[#101d35]">
              {totalBalance.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-base text-gray-500">ETB</span>
            </h2>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Matching Clients</p>
            <h2 className="mt-2 text-3xl font-bold text-[#101d35]">
              {filteredClients.length}
            </h2>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-bold text-[#101d35]">
                Registered Clients
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                View registered accounts and their wallet balances.
              </p>
            </div>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email or phone..."
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#d9ad55] md:w-80"
            />
          </div>

          {loading ? (
            <div className="py-16 text-center text-gray-500">
              Loading clients...
            </div>
          ) : error ? (
            <div className="rounded-xl bg-red-50 p-5 text-sm text-red-700">
              {error}
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="py-16 text-center text-gray-500">
              No clients found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead>
                  <tr className="border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500">
                    <th className="px-4 py-4">Client</th>
                    <th className="px-4 py-4">Email</th>
                    <th className="px-4 py-4">Phone</th>
                    <th className="px-4 py-4">Wallet Balance</th>
                    <th className="px-4 py-4">Registered</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredClients.map((client) => (
                    <tr
                      key={client.id}
                      className="border-b border-gray-50 transition hover:bg-gray-50"
                    >
                      <td className="px-4 py-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#101d35] font-bold text-[#d9ad55]">
                            {(client.name || client.fullName || "C")
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-[#101d35]">
                              {client.name || client.fullName || "Unnamed"}
                            </p>
                            <p className="text-xs text-gray-400">
                              Client account
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-5 text-sm text-gray-600">
                        {client.email}
                      </td>

                      <td className="px-4 py-5 text-sm text-gray-600">
                        {client.phone || "—"}
                      </td>

                      <td className="px-4 py-5">
                        <span className="font-semibold text-[#101d35]">
                          {Number(client.wallet?.balance || 0).toFixed(2)} ETB
                        </span>
                      </td>

                      <td className="px-4 py-5 text-sm text-gray-500">
                        {client.createdAt
                          ? new Date(client.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
