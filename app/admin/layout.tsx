
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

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

      <div className="min-h-screen lg:ml-64">
        {children}
      </div>
    </div>
  );
}
