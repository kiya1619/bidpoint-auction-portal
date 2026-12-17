"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Winner = {
  id: string;
  winningAmount: string;
  announcedAt: string;
  notifiedAt: string;
  auction: {
    id: string;
    startsAt: string;
    endsAt: string;
    minimumBid: string;
    maximumBid: string;
    product: {
      name: string;
      imageUrl?: string | null;
      description?: string | null;
      condition?: string | null;
    };
  };
};

const formatMoney = (value: string | number) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const confetti = [
  { left: "5%", delay: "0s", color: "#d9ad55" },
  { left: "14%", delay: "1.1s", color: "#ffffff" },
  { left: "23%", delay: "2.2s", color: "#e8bd66" },
  { left: "34%", delay: "0.6s", color: "#73d3a7" },
  { left: "43%", delay: "2.8s", color: "#ffffff" },
  { left: "55%", delay: "1.7s", color: "#d9ad55" },
  { left: "65%", delay: "3.3s", color: "#73d3a7" },
  { left: "76%", delay: "0.3s", color: "#ffffff" },
  { left: "86%", delay: "2.4s", color: "#d9ad55" },
  { left: "94%", delay: "1.3s", color: "#73d3a7" },
];

const floatingCelebration = [
  { left: "8%", top: "18%", delay: "0s", duration: "5.4s", symbol: "✦" },
  { left: "19%", top: "72%", delay: "1.2s", duration: "6.2s", symbol: "●" },
  { left: "31%", top: "24%", delay: "2.1s", duration: "5.8s", symbol: "★" },
  { left: "48%", top: "78%", delay: "0.7s", duration: "6.6s", symbol: "✦" },
  { left: "63%", top: "16%", delay: "1.8s", duration: "5.2s", symbol: "●" },
  { left: "74%", top: "68%", delay: "2.7s", duration: "6.4s", symbol: "★" },
  { left: "89%", top: "30%", delay: "0.4s", duration: "5.6s", symbol: "✦" },
];

export default function MyWinsPage() {
  const router = useRouter();
  const [winners, setWinners] = useState<Winner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadWins() {
      try {
        const response = await fetch("/api/my-winners", {
          cache: "no-store",
        });
        const data = await response.json();

        if (response.status === 401 || response.status === 403) {
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to load your winning items.");
        }

        setWinners(data.winners ?? []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadWins();
  }, [router]);

  const latestWin = winners[0];

  return (
    <main className="min-h-screen bg-[#f5f6f8]">
      <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-10">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#101d35] via-[#172a49] to-[#263b5c] px-6 py-10 text-white shadow-2xl md:px-10 md:py-12">
          <div className="win-glow absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#d9ad55]/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />

          {confetti.map((piece, index) => (
            <span
              key={index}
              className="confetti-piece"
              style={{
                left: piece.left,
                animationDelay: piece.delay,
                backgroundColor: piece.color,
              }}
            />
          ))}

          {floatingCelebration.map((item, index) => (
            <span
              key={index}
              aria-hidden="true"
              className="celebration-float"
              style={{
                left: item.left,
                top: item.top,
                animationDelay: item.delay,
                animationDuration: item.duration,
              }}
            >
              {item.symbol}
            </span>
          ))}

          <div className="relative z-10 max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#d9ad55]">
              Your winning moments
            </p>
            <div className="mt-4 flex items-center gap-4">
              <div className="win-float flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#d9ad55] text-3xl text-[#101d35] shadow-xl">
                ★
              </div>
              <div>
                <h1 className="text-3xl font-black md:text-5xl">
                  Congratulations!
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-300 md:text-base">
                  Your winning items are all in one place. Celebrate your
                  success and review every auction detail.
                </p>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="mt-8 rounded-2xl border border-gray-200 bg-white py-24 text-center text-gray-500">
            Loading your winning items...
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700"
          >
            {error}
          </div>
        ) : winners.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-gray-200 bg-white px-6 py-20 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#fffaf0] text-4xl text-[#d9ad55]">
              ☆
            </div>
            <h2 className="mt-6 text-2xl font-bold text-[#101d35]">
              Your winning story starts here
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-gray-500">
              When an auction is closed and you are the winner, your item will
              appear here with a special celebration.
            </p>
            <Link
              href="/auctions"
              className="mt-7 inline-flex rounded-xl bg-[#101d35] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#203655]"
            >
              Explore Auctions
            </Link>
          </div>
        ) : (
          <>
            {latestWin && (
              <section className="win-reveal mt-8 overflow-hidden rounded-3xl border border-[#d9ad55]/40 bg-white shadow-xl">
                <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
                  <div className="relative min-h-[360px] overflow-hidden bg-[#101d35]">
                    {latestWin.auction.product.imageUrl ? (
                      <img
                        src={latestWin.auction.product.imageUrl}
                        alt={latestWin.auction.product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full min-h-[360px] items-center justify-center text-8xl text-[#d9ad55]/60">
                        ★
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101d35]/85 via-transparent to-transparent" />
                    <div className="absolute left-6 top-6 rounded-full bg-[#d9ad55] px-4 py-2 text-xs font-black uppercase tracking-wider text-[#101d35] shadow-lg">
                      Latest win
                    </div>
                    <div className="absolute bottom-6 left-6 right-6">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#d9ad55]">
                        You won
                      </p>
                      <h2 className="mt-2 text-3xl font-black text-white md:text-4xl">
                        {latestWin.auction.product.name}
                      </h2>
                    </div>
                  </div>

                  <div className="flex flex-col justify-center p-6 md:p-9">
                    <div className="inline-flex w-fit items-center gap-2 rounded-full bg-green-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-green-700">
                      <span className="h-2 w-2 rounded-full bg-green-500" />
                      Winning result confirmed
                    </div>
                    <p className="mt-6 text-sm font-semibold text-gray-500">
                      Your winning bid
                    </p>
                    <p className="mt-2 text-5xl font-black text-[#101d35]">
                      {formatMoney(latestWin.winningAmount)}{" "}
                      <span className="text-lg text-gray-400">ETB</span>
                    </p>
                    <p className="mt-5 text-sm leading-6 text-gray-500">
                      {latestWin.auction.product.description ||
                        "This item was awarded to you after the auction closed."}
                    </p>

                    <div className="mt-7 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-gray-50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                          Won on
                        </p>
                        <p className="mt-2 font-bold text-[#101d35]">
                          {new Date(latestWin.announcedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="rounded-xl bg-gray-50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                          Condition
                        </p>
                        <p className="mt-2 font-bold text-[#101d35]">
                          {latestWin.auction.product.condition || "Not specified"}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/auctions/${latestWin.auction.id}`}
                      className="mt-7 inline-flex items-center justify-center rounded-xl bg-[#101d35] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#203655]"
                    >
                      View Auction Details →
                    </Link>
                  </div>
                </div>
              </section>
            )}

            <section className="mt-10">
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9a732c]">
                    Your collection
                  </p>
                  <h2 className="mt-2 text-2xl font-bold text-[#101d35]">
                    All won items
                  </h2>
                </div>
                <span className="rounded-full bg-white px-4 py-2 text-sm font-bold text-[#101d35] shadow-sm">
                  {winners.length} {winners.length === 1 ? "win" : "wins"}
                </span>
              </div>

              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {winners.map((winner, index) => (
                  <article
                    key={winner.id}
                    className="win-reveal overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
                    style={{ animationDelay: `${index * 80}ms` }}
                  >
                    <div className="relative h-52 overflow-hidden bg-gray-100">
                      {winner.auction.product.imageUrl ? (
                        <img
                          src={winner.auction.product.imageUrl}
                          alt={winner.auction.product.name}
                          className="h-full w-full object-cover transition duration-500 hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-6xl text-[#d9ad55]">
                          ★
                        </div>
                      )}
                      <div className="absolute right-4 top-4 rounded-full bg-[#101d35] px-3 py-1 text-xs font-bold text-[#d9ad55]">
                        WINNER
                      </div>
                    </div>

                    <div className="p-5">
                      <h3 className="text-lg font-bold text-[#101d35]">
                        {winner.auction.product.name}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-500">
                        {winner.auction.product.description ||
                          "Winning auction item"}
                      </p>

                      <div className="mt-5 flex items-end justify-between border-t border-gray-100 pt-4">
                        <div>
                          <p className="text-xs uppercase tracking-wider text-gray-400">
                            Winning bid
                          </p>
                          <p className="mt-1 text-xl font-black text-[#101d35]">
                            {formatMoney(winner.winningAmount)} ETB
                          </p>
                        </div>
                        <Link
                          href={`/auctions/${winner.auction.id}`}
                          className="text-sm font-bold text-[#9a732c] hover:text-[#101d35]"
                        >
                          Details →
                        </Link>
                      </div>

                      <p className="mt-4 text-xs text-gray-400">
                        Won{" "}
                        {new Date(winner.announcedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
