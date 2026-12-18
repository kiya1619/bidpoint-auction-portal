
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const sections = [
  { title: "Dashboard", href: "/admin" },
  { title: "Product Management", href: "/admin/products" },
  { title: "Auction Management", href: "/admin/auctions" },
  { title: "Auction Winners", href: "/admin/winners" },
  { title: "Client Management", href: "/admin/clients" },
  { title: "Wallet Management", href: "/admin/wallets" },
  { title: "Bid Monitoring", href: "/admin/bids" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9]">
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 flex-col bg-[#101d35] text-white lg:flex">
        <div className="border-b border-white/10 px-7 py-7">
          <Link href="/" className="text-2xl font-bold">
            BID<span className="text-[#d9ad55]">POINT</span>
          </Link>
          <p className="mt-2 text-xs uppercase tracking-widest text-gray-400">
            Administration
          </p>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto p-5">
          {sections.map((section) => {
            const active = pathname === section.href;

            return (
              <Link
                key={section.href}
                href={section.href}
                className={`block rounded-lg px-4 py-3 text-sm transition ${
                  active
                    ? "bg-white/10 font-semibold text-[#d9ad55]"
                    : "text-gray-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {section.title}
              </Link>
            );
          })}

          <Link
            href="/"
            className="block rounded-lg px-4 py-3 text-sm text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            View Public Website
          </Link>
        </nav>

        <div className="border-t border-white/10 p-5">
          <button
            onClick={logout}
            className="w-full px-4 py-3 text-left text-sm text-gray-300 hover:text-white"
          >
            Sign Out
          </button>
        </div>
      </aside>

      <div className="sticky top-0 z-50 border-b border-gray-200 bg-white shadow-sm lg:hidden">
        <div className="flex items-center justify-between bg-[#101d35] px-4 py-3 text-white">
          <Link href="/admin" className="text-xl font-bold">
            BID<span className="text-[#d9ad55]">POINT</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle admin menu"
            className="flex items-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm font-semibold"
          >
            Menu
            <span
              aria-hidden="true"
              className={`text-[#d9ad55] transition-transform ${
                mobileMenuOpen ? "rotate-180" : ""
              }`}
            >
              ▼
            </span>
          </button>
        </div>

        {mobileMenuOpen && (
          <nav className="absolute left-0 right-0 top-full max-h-[calc(100vh-64px)] overflow-y-auto border-b border-gray-200 bg-white p-3 shadow-xl">
            <div className="grid gap-2">
              {sections.map((section) => {
                const active = pathname === section.href;

                return (
                  <Link
                    key={section.href}
                    href={section.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`rounded-lg px-4 py-3 text-sm font-semibold ${
                      active
                        ? "bg-[#101d35] text-[#d9ad55]"
                        : "bg-gray-50 text-gray-700"
                    }`}
                  >
                    {section.title}
                  </Link>
                );
              })}

              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg bg-gray-50 px-4 py-3 text-sm font-semibold text-gray-700"
              >
                View Public Website
              </Link>

              <button
                onClick={logout}
                className="rounded-lg bg-red-50 px-4 py-3 text-left text-sm font-semibold text-red-600"
              >
                Sign Out
              </button>
            </div>
          </nav>
        )}
      </div>

      <div className="min-h-screen lg:ml-64">
        {children}
      </div>
    </div>
  );
}
