
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const secret = process.env.AUCTION_SCHEDULER_SECRET;

  if (!secret) {
    return NextResponse.json(
      { message: "Scheduler secret is not configured." },
      { status: 500 }
    );
  }

  if (
    request.headers.get("authorization") !== `Bearer ${secret}`
  ) {
    return NextResponse.json(
      { message: "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const now = new Date();

    // Activate auctions whose start time has arrived.
    const activated = await prisma.auction.updateMany({
      where: {
        status: "SCHEDULED",
        startsAt: { lte: now },
        endsAt: { gt: now },
      },
      data: {
        status: "LIVE",
      },
    });

    // Find auctions that have reached their closing time.
    const expired = await prisma.$queryRaw<{ id: string }[]>`
  SELECT "id"
  FROM "Auction"
  WHERE "status" IN ('SCHEDULED', 'LIVE')
    AND "endsAt" <= NOW()
`;

    const closedAuctions: string[] = [];

    for (const item of expired) {
      const result = await prisma.$transaction(async (tx) => {
        // Lock the auction to prevent bidding/closing races.
        const locked = await tx.$queryRaw<{ id: string }[]>`
          SELECT "id"
          FROM "Auction"
          WHERE "id" = ${item.id}
          FOR UPDATE
        `;

        if (locked.length === 0) return false;

        const auction = await tx.auction.findUnique({
          where: { id: item.id },
        });

        if (
  !auction ||
  !["SCHEDULED", "LIVE"].includes(auction.status)
) {
  return false;
}

const stillOpen = await tx.$queryRaw<{ open: boolean }[]>`
  SELECT ("endsAt" > NOW()) AS open
  FROM "Auction"
  WHERE "id" = ${item.id}
`;

if (!stillOpen[0]?.open) {
  // Auction has expired; continue closing it.
} else {
  return false;
}

        const bids = await tx.bid.findMany({
          where: {
            auctionId: item.id,
            status: "ACCEPTED",
          },
          select: {
            id: true,
            userId: true,
            amount: true,
          },
        });

        const groups = new Map<string, typeof bids>();

        for (const bid of bids) {
          const key = bid.amount.toFixed(2);
          const group = groups.get(key) ?? [];
          group.push(bid);
          groups.set(key, group);
        }

        const uniqueBids: typeof bids = [];
        const duplicateBids: typeof bids = [];

        for (const group of groups.values()) {
          if (group.length === 1) {
            uniqueBids.push(group[0]);
          } else {
            duplicateBids.push(...group);
          }
        }

        if (duplicateBids.length > 0) {
          await tx.bid.updateMany({
            where: {
              id: {
                in: duplicateBids.map((bid) => bid.id),
              },
            },
            data: {
              status: "INVALID_DUPLICATE",
            },
          });
        }

        // Refund duplicate bids only when configured.
        if (auction.duplicateFeePolicy === "REFUND_DUPLICATES") {
          for (const bid of duplicateBids) {
            const wallet = await tx.wallet.findUniqueOrThrow({
              where: { userId: bid.userId },
            });

            await tx.wallet.update({
              where: { id: wallet.id },
              data: {
                balance: {
                  increment: auction.participationFee,
                },
              },
            });

            await tx.walletTransaction.create({
              data: {
                walletId: wallet.id,
                userId: bid.userId,
                amount: auction.participationFee,
                type: "REFUND",
                reason: `Duplicate bid refund for auction ${item.id}`,
                reference: `DUPLICATE-REFUND-${bid.id}`,
              },
            });
          }
        }

        uniqueBids.sort((a, b) =>
          a.amount.comparedTo(b.amount)
        );

        const winningBid = uniqueBids[0] ?? null;

        if (winningBid) {
          await tx.winner.create({
            data: {
              auctionId: item.id,
              userId: winningBid.userId,
              bidId: winningBid.id,
              winningAmount: winningBid.amount,
            },
          });
        }

        await tx.auction.update({
          where: { id: item.id },
          data: {
            status: "CLOSED",
            resultStatus: winningBid ? "WINNER" : "NO_WINNER",
          },
        });

        return true;
      });

      if (result) {
        closedAuctions.push(item.id);
      }
    }

    return NextResponse.json({
      success: true,
      activatedAuctions: activated.count,
      closedAuctions: closedAuctions.length,
      closedAuctionIds: closedAuctions,
    });
  } catch (error) {
    console.error("Auction scheduler error:", error);

    return NextResponse.json(
      { message: "Auction scheduler failed." },
      { status: 500 }
    );
  }
}
