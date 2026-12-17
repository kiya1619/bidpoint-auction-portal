
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Product = {
  id: string;
  name: string;
  condition: string;
};

type Auction = {
  id: string;
  status: string;
  participationFee: string | number;
  minimumBid: string | number;
  maximumBid: string | number;
  startsAt: string;
  endsAt: string;
  duplicateFeePolicy?: string;
  productId?: string;
  product?: {
    name: string;
    imageUrl?: string | null;
  };
  _count?: {
    bids: number;
  };
  winner?: {
    user?: {
      name: string;
    };
  } | null;
};

type EditForm = {
  productId: string;
  participationFee: string;
  minimumBid: string;
  maximumBid: string;
  durationHours: string;
  startsAt: string;
  duplicateFeePolicy: string;
};

const emptyEditForm: EditForm = {
  productId: "",
  participationFee: "70",
  minimumBid: "1.00",
  maximumBid: "100.00",
  durationHours: "24",
  startsAt: "",
  duplicateFeePolicy: "ADMIN_DECIDES",
};

export default function AdminAuctionsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [productId, setProductId] = useState("");
  const [participationFee, setParticipationFee] = useState("70");
  const [minimumBid, setMinimumBid] = useState("1.00");
  const [maximumBid, setMaximumBid] = useState("100.00");
  const [durationHours, setDurationHours] = useState("24");
  const [startsAt, setStartsAt] = useState("");
  const [duplicateFeePolicy, setDuplicateFeePolicy] =
    useState("ADMIN_DECIDES");

  const [editingAuction, setEditingAuction] = useState<Auction | null>(null);
  const [editForm, setEditForm] = useState<EditForm>(emptyEditForm);
  const [editSaving, setEditSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  async function loadData() {
    try {
      const [productResponse, auctionResponse] = await Promise.all([
        fetch("/api/admin/products"),
        fetch("/api/admin/auctions"),
      ]);

      const productData = await productResponse.json();
      const auctionData = await auctionResponse.json();

      if (!productResponse.ok || !auctionResponse.ok) {
        setMessage("Could not load auction management data.");
        return;
      }

      setProducts(productData.products || []);
      setAuctions(auctionData.auctions || []);
    } catch {
      setMessage("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function createAuction(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/auctions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId,
          participationFee,
          minimumBid,
          maximumBid,
          durationHours: Number(durationHours),
          startsAt: startsAt || undefined,
          duplicateFeePolicy,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not create auction.");
        return;
      }

      setMessage("Auction created successfully.");
      setShowCreate(false);

      setProductId("");
      setParticipationFee("70");
      setMinimumBid("1.00");
      setMaximumBid("100.00");
      setDurationHours("24");
      setStartsAt("");
      setDuplicateFeePolicy("ADMIN_DECIDES");

      await loadData();
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString();
  }

  function toLocalDateTime(date: string) {
    const value = new Date(date);
    const local = new Date(
      value.getTime() - value.getTimezoneOffset() * 60000
    );
    return local.toISOString().slice(0, 16);
  }

  function statusStyle(status: string) {
    switch (status) {
      case "LIVE":
        return "bg-green-100 text-green-700";
      case "SCHEDULED":
        return "bg-blue-100 text-blue-700";
      case "CLOSED":
        return "bg-gray-100 text-gray-700";
      default:
        return "bg-yellow-100 text-yellow-700";
    }
  }

  function openEdit(auction: Auction) {
    const duration = Math.max(
      1,
      Math.round(
        (new Date(auction.endsAt).getTime() -
          new Date(auction.startsAt).getTime()) /
          3600000
      )
    );

    setEditingAuction(auction);
    setEditForm({
      productId: auction.productId || "",
      participationFee: String(auction.participationFee),
      minimumBid: String(auction.minimumBid),
      maximumBid: String(auction.maximumBid),
      durationHours: String(duration),
      startsAt: toLocalDateTime(auction.startsAt),
      duplicateFeePolicy: auction.duplicateFeePolicy || "ADMIN_DECIDES",
    });
    setMessage("");
  }

  async function saveAuction(e: React.FormEvent) {
    e.preventDefault();

    if (!editingAuction) return;

    setEditSaving(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/auctions/${editingAuction.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...editForm,
            durationHours: Number(editForm.durationHours),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not update auction.");
        return;
      }

      setEditingAuction(null);
      setEditForm(emptyEditForm);
      setMessage("Auction updated successfully.");
      await loadData();
    } catch {
      setMessage("Unable to update auction. Please try again.");
    } finally {
      setEditSaving(false);
    }
  }

  async function deleteAuction(auction: Auction) {
    const confirmed = window.confirm(
      `Are you sure you want to delete the scheduled auction for "${auction.product?.name || "this product"}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(auction.id);
    setMessage("");

    try {
      const response = await fetch(`/api/admin/auctions/${auction.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not delete auction.");
        return;
      }

      setMessage("Auction deleted successfully.");
      await loadData();
    } catch {
      setMessage("Unable to delete auction. Please try again.");
    } finally {
      setDeletingId("");
    }
  }

  const durationOptions = [
    { value: "1", label: "1 hour" },
    { value: "6", label: "6 hours" },
    { value: "12", label: "12 hours" },
    { value: "24", label: "24 hours" },
    { value: "48", label: "48 hours" },
    { value: "72", label: "3 days" },
    { value: "168", label: "7 days" },
    { value: "720", label: "30 days" },
  ];

  const filteredAuctions = auctions.filter((auction) => {
    const searchText = search.trim().toLowerCase();
    const matchesSearch =
      !searchText ||
      auction.product?.name?.toLowerCase().includes(searchText) ||
      auction.id.toLowerCase().includes(searchText);
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "LIVE" &&
        (auction.status === "LIVE" || auction.status === "STARTING")) ||
      auction.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <main className="min-h-screen bg-[#f3f5f8] px-5 py-8 text-[#172033] md:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#a17b35]">
              BidPoint Administration
            </p>
            <h1 className="mt-2 text-3xl font-bold">Auction Management</h1>
            <p className="mt-2 text-sm text-gray-500">
              Create auctions and monitor their progress.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="rounded-xl bg-[#c69a45] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#b78b39]"
            >
              + Create Auction
            </button>
            <Link
              href="/admin"
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold hover:bg-gray-50"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>

        {message && (
          <div className="mb-6 rounded-xl border border-[#e9dfc9] bg-[#f7f2e8] p-4 text-sm text-[#76591f]">
            {message}
          </div>
        )}

        <div>
          {showCreate && (
            <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4">
              <section className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
                <div className="mb-6 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#a17b35]">
                      New Auction
                    </p>
                    <h2 className="mt-1 text-2xl font-bold">Create Auction</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Configure the auction details below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100"
                    aria-label="Close create auction window"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={createAuction} className="space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Select Product
                    </label>
                    <select
                      required
                      value={productId}
                      onChange={(e) => setProductId(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#b38b43]"
                    >
                      <option value="">Choose a product</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                    {products.length === 0 && (
                      <p className="mt-2 text-xs text-amber-700">
                        Add a product before creating an auction.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Participation Fee (ETB)
                    </label>
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={participationFee}
                      onChange={(e) => setParticipationFee(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#b38b43]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Minimum Bid
                      </label>
                      <input
                        required
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={minimumBid}
                        onChange={(e) => setMinimumBid(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3 py-3 outline-none focus:border-[#b38b43]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Maximum Bid
                      </label>
                      <input
                        required
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={maximumBid}
                        onChange={(e) => setMaximumBid(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3 py-3 outline-none focus:border-[#b38b43]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Auction Duration
                    </label>
                    <select
                      value={durationHours}
                      onChange={(e) => setDurationHours(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#b38b43]"
                    >
                      {durationOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Start Date and Time
                    </label>
                    <input
                      type="datetime-local"
                      value={startsAt}
                      onChange={(e) => setStartsAt(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#b38b43]"
                    />
                    <p className="mt-2 text-xs text-gray-400">
                      Leave empty to start the auction immediately.
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Duplicate Bid Fee Policy
                    </label>
                    <select
                      value={duplicateFeePolicy}
                      onChange={(e) => setDuplicateFeePolicy(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#b38b43]"
                    >
                      <option value="ADMIN_DECIDES">Admin decides</option>
                      <option value="REFUND_DUPLICATES">
                        Refund duplicate bids
                      </option>
                      <option value="NO_REFUND">No refund</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">
                    <button
                      type="button"
                      onClick={() => setShowCreate(false)}
                      className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving || products.length === 0}
                      className="rounded-xl bg-[#172033] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#263957] disabled:opacity-50"
                    >
                      {saving ? "Creating Auction..." : "Create Auction"}
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}

          <section className="min-w-0">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">All Auctions</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {auctions.length} auction(s) registered
                </p>
              </div>

              <button
                onClick={loadData}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold hover:bg-gray-50"
              >
                Refresh
              </button>
            </div>

            <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row">
              <div className="relative flex-1">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  🔍
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by product name or auction ID..."
                  className="w-full rounded-xl border border-gray-200 py-3 pl-11 pr-4 outline-none focus:border-[#b38b43]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-4 py-3 font-semibold outline-none focus:border-[#b38b43]"
              >
                <option value="ALL">All statuses</option>
                <option value="LIVE">Active</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-gray-500">
                Loading auctions...
              </div>
            ) : filteredAuctions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
                <h3 className="font-semibold">No auctions found</h3>
                <p className="mt-2 text-sm text-gray-500">
                  Try another search or status filter.
                </p>
              </div>
            ) : (
              <div className="max-h-[calc(100vh-210px)] space-y-4 overflow-y-auto pr-2 scrollbar-thin">
                {filteredAuctions.map((auction) => {
                  const canManage =
                    auction.status === "SCHEDULED" &&
                    (auction._count?.bids ?? 0) === 0 &&
                    !auction.winner;

                  return (
                    <article
                      key={auction.id}
                      className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:border-[#c69a45]/60 hover:shadow-md"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 bg-gradient-to-r from-[#101d35] to-[#263b5c] p-5 text-white">
                        <div>
                          <h3 className="text-lg font-bold">
                            {auction.product?.name || "Auction Product"}
                          </h3>
                          <p className="mt-1 text-xs text-gray-300">
                            ID: {auction.id}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
                            auction.status
                          )}`}
                        >
                          {auction.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-4 p-5 md:grid-cols-4">
                        <div>
                          <p className="text-xs text-gray-400">
                            Participation
                          </p>
                          <p className="mt-1 font-bold">
                            {auction.participationFee} ETB
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-400">Bid Range</p>
                          <p className="mt-1 font-bold">
                            {auction.minimumBid} - {auction.maximumBid}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-400">Total Bids</p>
                          <p className="mt-1 font-bold">
                            {auction._count?.bids ?? 0}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-400">Duration</p>
                          <p className="mt-1 font-bold">
                            {Math.max(
                              0,
                              Math.round(
                                (new Date(auction.endsAt).getTime() -
                                  new Date(auction.startsAt).getTime()) /
                                  3600000
                              )
                            )}{" "}
                            hours
                          </p>
                        </div>
                      </div>

                      <div className="mx-5 grid gap-2 border-t border-gray-100 pt-4 text-sm sm:grid-cols-2">
                        <p>
                          <span className="text-gray-400">Starts:</span>{" "}
                          {formatDate(auction.startsAt)}
                        </p>
                        <p>
                          <span className="text-gray-400">Ends:</span>{" "}
                          {formatDate(auction.endsAt)}
                        </p>
                      </div>

                      {auction.winner?.user?.name && (
                        <p className="mx-5 mt-3 text-sm font-semibold text-green-700">
                          Winner: {auction.winner.user.name}
                        </p>
                      )}

                      {canManage ? (
                        <div className="m-5 flex flex-wrap gap-3 border-t border-gray-100 pt-4">
                          <button
                            type="button"
                            onClick={() => openEdit(auction)}
                            className="rounded-xl bg-[#172033] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#263957]"
                          >
                            Edit Auction
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteAuction(auction)}
                            disabled={deletingId === auction.id}
                            className="rounded-xl border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            {deletingId === auction.id
                              ? "Deleting..."
                              : "Delete Auction"}
                          </button>
                        </div>
                      ) : (
                        <p className="m-5 border-t border-gray-100 pt-4 text-xs text-gray-400">
                          {auction.status === "SCHEDULED"
                            ? "Editing and deletion are unavailable because this auction has bids or a winner."
                            : "This auction is protected from editing and deletion."}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {editingAuction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#a17b35]">
                  Auction Configuration
                </p>
                <h2 className="mt-1 text-2xl font-bold">Edit Auction</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {editingAuction.product?.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingAuction(null)}
                className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close edit window"
              >
                ✕
              </button>
            </div>

            <form onSubmit={saveAuction} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Select Product
                </label>
                <select
                  required
                  value={editForm.productId}
                  onChange={(e) =>
                    setEditForm({ ...editForm, productId: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#b38b43]"
                >
                  <option value="">Choose a product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Participation Fee (ETB)
                </label>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={editForm.participationFee}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      participationFee: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#b38b43]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Minimum Bid
                  </label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={editForm.minimumBid}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        minimumBid: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 outline-none focus:border-[#b38b43]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Maximum Bid
                  </label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={editForm.maximumBid}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        maximumBid: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 outline-none focus:border-[#b38b43]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Auction Duration
                </label>
                <select
                  value={editForm.durationHours}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      durationHours: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#b38b43]"
                >
                  {durationOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Start Date and Time
                </label>
                <input
                  required
                  type="datetime-local"
                  value={editForm.startsAt}
                  onChange={(e) =>
                    setEditForm({ ...editForm, startsAt: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#b38b43]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Duplicate Bid Fee Policy
                </label>
                <select
                  value={editForm.duplicateFeePolicy}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      duplicateFeePolicy: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#b38b43]"
                >
                  <option value="ADMIN_DECIDES">Admin decides</option>
                  <option value="REFUND_DUPLICATES">
                    Refund duplicate bids
                  </option>
                  <option value="NO_REFUND">No refund</option>
                </select>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">
                <button
                  type="button"
                  onClick={() => setEditingAuction(null)}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={editSaving}
                  className="rounded-xl bg-[#172033] px-6 py-3 text-sm font-semibold text-white hover:bg-[#263957] disabled:opacity-50"
                >
                  {editSaving ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
