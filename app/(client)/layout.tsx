"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type AuthUser = {
  name: string;
  email: string;
  role: string;
  wallet?: {
    balance: string | number;
  } | null;
};

const sections = [
  { title: "Dashboard", href: "/dashboard" },
  { title: "Auctions", href: "/auctions" },
  { title: "My Bids", href: "/my-bids" },
  { title: "My Wins", href: "/my-wins" },
];

function ClientLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();

        if (!response.ok || !data.authenticated) {
          router.replace("/login");
          return;
        }

        setUser(data.user);
      } catch {
        router.replace("/login");
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, [router]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f5f6f8]">
        <p className="text-gray-500">Loading your account...</p>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-[#101d35] text-white lg:flex">
        <div className="border-b border-white/10 px-7 py-7">
          <Link href="/" className="text-2xl font-bold">
            BID<span className="text-[#d9ad55]">POINT</span>
          </Link>
          <p className="mt-2 text-xs uppercase tracking-widest text-gray-400">
            Client Portal
          </p>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto p-5">
          {sections.map((section) => {
            const active =
              pathname === section.href ||
              (section.href !== "/dashboard" &&
                pathname.startsWith(`${section.href}/`));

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
          <div className="mb-4 rounded-xl bg-gradient-to-br from-[#d9ad55] to-[#b78b39] p-4 text-[#101d35] shadow-lg">
            <p className="text-xs font-bold uppercase tracking-widest opacity-70">
              Available Balance
            </p>
            <p className="mt-2 text-2xl font-black">
              {Number(user.wallet?.balance || 0).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-sm">ETB</span>
            </p>
          </div>

          <div className="mb-4 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d9ad55] font-bold text-[#101d35]">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-gray-400">{user.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full rounded-lg px-4 py-3 text-left text-sm text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            Sign Out
          </button>
        </div>
      </aside>

      <div className="sticky top-0 z-30 lg:hidden">
        <header className="flex items-center justify-between bg-[#101d35] px-5 py-4 text-white">
          <Link href="/" className="text-xl font-bold">
            BID<span className="text-[#d9ad55]">POINT</span>
          </Link>
          <div className="text-right">
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="mt-1 text-xs font-bold text-[#d9ad55]">
              {Number(user.wallet?.balance || 0).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              ETB
            </p>
          </div>
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-gray-200 bg-white px-4 py-3 shadow-sm">
          {sections.map((section) => (
            <Link
              key={section.href}
              href={section.href}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm ${
                pathname === section.href ||
                (section.href !== "/dashboard" &&
                  pathname.startsWith(`${section.href}/`))
                  ? "bg-[#101d35] text-white"
                  : "text-gray-600"
              }`}
            >
              {section.title}
            </Link>
          ))}
          <button
            onClick={logout}
            className="whitespace-nowrap rounded-lg px-4 py-2 text-sm text-red-600"
          >
            Sign Out
          </button>
        </nav>
      </div>

      <div className="min-h-screen lg:ml-64">{children}</div>
    </div>
  );
}

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-[#f5f6f8]">
          <p className="text-gray-500">Loading your account...</p>
        </main>
      }
    >
      <ClientLayoutContent>{children}</ClientLayoutContent>
    </Suspense>
  );
}
