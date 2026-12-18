
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminToast from "./_components/AdminToast";

type Stats = {
  clients: number;
  products: number;
  auctions: number;
  bids: number;
  liveAuctions: number;
};

export default function AdminDashboard() {
  const router = useRouter();

  const [stats, setStats] = useState<Stats>({
    clients: 0,
    products: 0,
    auctions: 0,
    bids: 0,
    liveAuctions: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const responses = await Promise.all([
          fetch("/api/admin/clients"),
          fetch("/api/admin/products"),
          fetch("/api/admin/auctions"),
          fetch("/api/admin/bids"),
        ]);

        if (responses.some((res) => res.status === 401 || res.status === 403)) {
          router.push("/login");
          return;
        }

        if (responses.some((res) => !res.ok)) {
          throw new Error("Unable to retrieve admin statistics.");
        }

        const [clientsData, productsData, auctionsData, bidsData] =
          await Promise.all(responses.map((res) => res.json()));

        const auctions = auctionsData.auctions ?? [];

        setStats({
          clients: clientsData.clients?.length ?? 0,
          products: productsData.products?.length ?? 0,
          auctions: auctions.length,
          bids: bidsData.bids?.length ?? 0,
          liveAuctions: auctions.filter(
            (auction: { status: string }) => auction.status === "LIVE"
          ).length,
        });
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

  const cards = [
    {
      label: "Registered Clients",
      value: stats.clients,
      icon: "♙",
      color: "text-blue-700",
      bg: "bg-blue-50",
    },
    {
      label: "Total Products",
      value: stats.products,
      icon: "◇",
      color: "text-purple-700",
      bg: "bg-purple-50",
    },
    {
      label: "Total Auctions",
      value: stats.auctions,
      icon: "⚖",
      color: "text-amber-700",
      bg: "bg-amber-50",
    },
    {
      label: "Total Bids",
      value: stats.bids,
      icon: "↗",
      color: "text-green-700",
      bg: "bg-green-50",
    },
  ];

  const sections = [
    {
      title: "Product Management",
      description: "Create, update and manage auction products.",
      href: "/admin/products",
      icon: "◇",
    },
    {
      title: "Auction Management",
      description: "Create, schedule and monitor auctions.",
      href: "/admin/auctions",
      icon: "⚖",
    },
    {
      title: "Auction Winners",
      description: "Review auction winners and notify them.",
      href: "/admin/winners",
      icon: "★",
    },
    {
      title: "Client Management",
      description: "View registered clients and their accounts.",
      href: "/admin/clients",
      icon: "♙",
    },
    {
      title: "Wallet Management",
      description: "Credit or debit client wallet balances.",
      href: "/admin/wallets",
      icon: "◈",
    },
    {
      title: "Bid Monitoring",
      description: "Review all bids submitted by clients.",
      href: "/admin/bids",
      icon: "↗",
    },
  ];

  return (
    <div>
      <header className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-5 md:px-10">
        <div>
          <p className="text-xs uppercase tracking-widest text-gray-400">
            Administration
          </p>
          <h1 className="mt-1 text-xl font-bold text-[#101d35]">
            Dashboard Overview
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-sm font-semibold text-gray-600 sm:block">
            Administrator
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#101d35] font-bold text-[#d9ad55]">
            A
          </div>
        </div>
      </header>

      <main className="p-6 md:p-10">
        <div className="mb-9">
          <h2 className="text-2xl font-bold text-[#101d35]">
            Welcome to BidPoint
          </h2>
          <p className="mt-2 text-gray-500">
            Manage your auction platform from one central location.
          </p>
        </div>

        <AdminToast
          message={error}
          tone="error"
          onDismiss={() => setError("")}
        />

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{card.label}</p>
                <span
                  className={`${card.bg} ${card.color} flex h-10 w-10 items-center justify-center rounded-lg text-xl`}
                >
                  {card.icon}
                </span>
              </div>
              <h3 className="mt-5 text-3xl font-bold text-[#101d35]">
                {loading ? "..." : card.value}
              </h3>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-6 rounded-2xl bg-[#101d35] p-7 text-white md:flex-row md:p-9">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#d9ad55]">
              Platform activity
            </p>
            <h3 className="mt-3 text-2xl font-bold">
              {loading ? "..." : stats.liveAuctions} Live Auctions
            </h3>
            <p className="mt-2 text-sm text-gray-300">
              Currently open for client participation.
            </p>
          </div>

          <Link
            href="/admin/auctions"
            className="rounded-lg bg-[#c69a45] px-7 py-3 font-bold text-white hover:bg-[#b78b39]"
          >
            Manage Auctions
          </Link>
        </div>

        <div className="mt-10">
          <h2 className="mb-6 text-xl font-bold text-[#101d35]">
            Management Center
          </h2>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {sections.map((section) => (
              <Link
                key={section.href}
                href={section.href}
                className="group rounded-xl border border-gray-100 bg-white p-6 shadow-sm transition hover:border-[#c69a45] hover:shadow-lg"
              >
                <div className="mb-5 text-3xl text-[#b78b39]">
                  {section.icon}
                </div>

                <h3 className="font-bold text-[#101d35] group-hover:text-[#b78b39]">
                  {section.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {section.description}
                </p>

                <p className="mt-5 text-sm font-bold text-[#b78b39]">
                  Open section →
                </p>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
