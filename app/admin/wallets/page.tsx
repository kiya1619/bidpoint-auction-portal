
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminToast from "../_components/AdminToast";

type Client = {
  id: string;
  name?: string;
  fullName?: string;
  email: string;
  phone?: string;
  wallet?: {
    id?: string;
    balance: string | number;
  };
};

type Transaction = {
  id: string;
  type: string;
  amount: string | number;
  description?: string;
  createdAt: string;
};

export default function AdminWalletsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedClient, setSelectedClient] = useState("");
  const [search, setSearch] = useState("");
  const [amount, setAmount] = useState("");
const [type, setType] = useState<"ADMIN_CREDIT" | "ADMIN_DEBIT">("ADMIN_CREDIT");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadClients() {
    const response = await fetch("/api/admin/clients", {
      cache: "no-store",
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load clients.");
    }

    setClients(data.clients || []);
  }


async function loadTransactions(clientId: string) {
  if (!clientId) {
    setTransactions([]);
    return;
  }

  try {
    const response = await fetch(
      `/api/admin/wallets/${encodeURIComponent(clientId)}/transactions`,
      { cache: "no-store" }
    );

    const data = await response.json();

    if (response.ok) {
      setTransactions(data.transactions || []);
    } else {
      setTransactions([]);
      setError(data.message || "Unable to load transaction history.");
    }
  } catch {
    setTransactions([]);
    setError("Unable to load transaction history.");
  }
}


  useEffect(() => {
    loadClients()
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Unable to load wallets.")
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadTransactions(selectedClient);
  }, [selectedClient]);

  const selected = clients.find((client) => client.id === selectedClient);

  const filteredClients = clients.filter((client) =>
    [
      client.name,
      client.fullName,
      client.email,
      client.phone,
    ]
      .filter(Boolean)
      .some((value) =>
        String(value).toLowerCase().includes(search.toLowerCase())
      )
  );

  async function handleAdjustment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");

    const numericAmount = Number(amount);

    if (!selectedClient) {
      setError("Please select a client.");
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a valid amount greater than zero.");
      return;
    }

    if (!reason.trim()) {
      setError("Please enter a transaction reason.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/admin/wallets/adjust", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    userId: selectedClient,
    amount: numericAmount.toFixed(2),
    type,
    reason: reason.trim(),
  }),
});

const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Wallet adjustment failed.");
      }

      setMessage("Wallet updated successfully.");
      setAmount("");
      setReason("");

      await loadClients();
      await loadTransactions(selectedClient);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  const totalBalance = clients.reduce(
    (total, client) => total + Number(client.wallet?.balance || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#f3f5f8]">
      <header className="bg-gradient-to-r from-[#101d35] via-[#172a49] to-[#263b5c] px-6 py-8 text-white shadow-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#d9ad55]">
              BidPoint Administration
            </p>
            <h1 className="mt-2 text-3xl font-bold">Wallet Management</h1>
            <p className="mt-2 text-sm text-gray-300">
              Review client balances and manage wallet adjustments.
            </p>
          </div>

          <Link
            href="/admin"
            className="rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold transition hover:bg-white/20"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-7 px-6 py-8">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
              Registered Clients
            </p>
            <div className="mt-3 flex items-end justify-between">
              <h2 className="text-4xl font-black text-[#101d35]">
                {clients.length}
              </h2>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                Active accounts
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
              Total Wallet Balances
            </p>
            <h2 className="mt-3 text-4xl font-black text-[#101d35]">
              {totalBalance.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-base text-gray-500">ETB</span>
            </h2>
          </div>

          <div className="rounded-2xl border border-[#d9ad55]/30 bg-gradient-to-br from-[#fffaf0] to-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#9a732c]">
              Selected Client
            </p>
            <p className="mt-3 truncate text-xl font-bold text-[#101d35]">
              {selected
                ? selected.name || selected.fullName || selected.email
                : "No client selected"}
            </p>
            <p className="mt-2 text-sm text-gray-500">
              {selected
                ? `${Number(selected.wallet?.balance || 0).toFixed(2)} ETB available`
                : "Choose a client from the list"}
            </p>
          </div>
        </div>

        <AdminToast
          message={error}
          tone="error"
          onDismiss={() => setError("")}
        />
        <AdminToast
          message={message}
          tone="success"
          onDismiss={() => setMessage("")}
        />

        <div className="grid items-start gap-7 lg:grid-cols-[360px_minmax(0,1fr)]">
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:sticky lg:top-6">
            <h2 className="text-xl font-bold text-[#101d35]">
              Client Wallets
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Select a client to manage their wallet.
            </p>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clients..."
              className="mt-5 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#d9ad55]"
            />

            <div className="mt-4 max-h-[calc(100vh-330px)] min-h-[220px] space-y-2 overflow-y-auto pr-1">
              {loading ? (
                <p className="py-8 text-center text-gray-500">
                  Loading clients...
                </p>
              ) : filteredClients.length === 0 ? (
                <p className="py-8 text-center text-gray-500">
                  No clients found.
                </p>
              ) : (
                filteredClients.map((client) => (
                  <button
                    key={client.id}
                    onClick={() => {
                      setSelectedClient(client.id);
                      setMessage("");
                      setError("");
                    }}
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      selectedClient === client.id
                        ? "border-[#d9ad55] bg-[#fffaf0]"
                        : "border-gray-100 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#101d35]">
                          {client.name || client.fullName || "Unnamed Client"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {client.email}
                        </p>
                      </div>
                      <p className="whitespace-nowrap text-sm font-bold text-[#101d35]">
                        {Number(client.wallet?.balance || 0).toFixed(2)} ETB
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>

          <section className="min-w-0 space-y-7">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-[#101d35]">
                Wallet Adjustment
              </h2>

              {selected ? (
                <>
                  <div className="mt-5 rounded-xl bg-[#101d35] p-5 text-white">
                    <p className="text-sm text-gray-300">
                      Selected Client
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                      {selected.name || selected.fullName || selected.email}
                    </p>
                    <p className="mt-4 text-sm text-gray-300">
                      Available Balance
                    </p>
                    <p className="mt-1 text-3xl font-bold text-[#d9ad55]">
                      {Number(selected.wallet?.balance || 0).toFixed(2)} ETB
                    </p>
                  </div>

                  <form onSubmit={handleAdjustment} className="mt-6 space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Transaction Type
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setType("ADMIN_CREDIT")}
                          className={`rounded-xl border p-3 font-semibold ${
                            type === "ADMIN_CREDIT"
                              ? "border-green-600 bg-green-50 text-green-700"
                              : "border-gray-200 text-gray-500"
                          }`}
                        >
                          + Credit
                        </button>
                        <button
                          type="button"
                          onClick={() => setType("ADMIN_DEBIT")}
                          className={`rounded-xl border p-3 font-semibold ${
                            type === "ADMIN_DEBIT"
                              ? "border-red-600 bg-red-50 text-red-700"
                              : "border-gray-200 text-gray-500"
                          }`}
                        >
                          − Debit
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Amount (ETB)
                      </label>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="Enter amount"
                        required
                        className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#d9ad55]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        Reason / Description
                      </label>
                      <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Explain why this adjustment is being made..."
                        required
                        rows={3}
                        className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#d9ad55]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full rounded-xl bg-[#101d35] py-3 font-semibold text-white transition hover:bg-[#1b3154] disabled:opacity-50"
                    >
                      {saving
  ? "Processing..."
  : `Confirm ${type === "ADMIN_CREDIT" ? "CREDIT" : "DEBIT"}`}
                    </button>
                  </form>
                </>
              ) : (
                <div className="mt-5 rounded-xl bg-gray-50 py-16 text-center text-gray-500">
                  Select a client to manage their wallet.
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-[#101d35]">
                Transaction History
              </h2>

              {!selectedClient ? (
                <p className="mt-5 text-sm text-gray-500">
                  Select a client to view transactions.
                </p>
              ) : transactions.length === 0 ? (
                <p className="mt-5 text-sm text-gray-500">
                  No transactions found, or transaction history is unavailable.
                </p>
              ) : (
                <div className="mt-5 max-h-[420px] space-y-3 overflow-y-auto pr-2">
                  {transactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3"
                    >
                      <div>
                        <p className="font-semibold text-[#101d35]">
                          {transaction.type.replaceAll("_", " ")}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {transaction.description || "Wallet transaction"}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {new Date(transaction.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <p className="whitespace-nowrap font-bold text-[#101d35]">
                        {Number(transaction.amount).toFixed(2)} ETB
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
