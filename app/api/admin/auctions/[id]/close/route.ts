
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  request: Request,
  { params }: RouteContext
) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const { id: auctionId } = await params;

    const result = await prisma.$transaction(async (tx) => {
      // Lock auction to prevent simultaneous bidding and closing.
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id"
        FROM "Auction"
        WHERE "id" = ${auctionId}
        FOR UPDATE
      `;

      if (locked.length === 0) {
        throw new Error("AUCTION_NOT_FOUND");
      }

      const auction = await tx.auction.findUniqueOrThrow({
        where: { id: auctionId },
      });

      if (auction.status === "CLOSED") {
        throw new Error("ALREADY_CLOSED");
      }

      if (auction.status === "CANCELLED") {
        throw new Error("AUCTION_CANCELLED");
      }

      if (new Date() < auction.endsAt) {
        throw new Error("AUCTION_NOT_ENDED");
      }

      // Retrieve every accepted bid.
      const bids = await tx.bid.findMany({
        where: {
          auctionId,
          status: "ACCEPTED",
        },
        orderBy: {
          createdAt: "asc",
        },
        select: {
          id: true,
          userId: true,
          amount: true,
          feeTransactionId: true,
        },
      });

      // Group amounts using two decimal places.
      const amountGroups = new Map<
        string,
        typeof bids
      >();

      for (const bid of bids) {
        const key = bid.amount.toFixed(2);

        const group = amountGroups.get(key) ?? [];
        group.push(bid);

        amountGroups.set(key, group);
      }

      const uniqueBids: typeof bids = [];
      const duplicateBids: typeof bids = [];

      for (const group of amountGroups.values()) {
        if (group.length === 1) {
          uniqueBids.push(group[0]);
        } else {
          duplicateBids.push(...group);
        }
      }

      // Mark every repeated amount as invalid.
      for (const bid of duplicateBids) {
        await tx.bid.update({
          where: { id: bid.id },
          data: { status: "INVALID_DUPLICATE" },
        });
      }

      // Apply automatic duplicate fee refunds when configured.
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
              reason: `Refund for duplicate bid in auction ${auctionId}`,
              reference: `DUPLICATE-REFUND-${bid.id}`,
            },
          });
        }
      }

      // Find the lowest amount submitted exactly once.
      uniqueBids.sort((a, b) => a.amount.comparedTo(b.amount));

      const winningBid = uniqueBids[0] ?? null;

      let winner = null;

      if (winningBid) {
        winner = await tx.winner.create({
          data: {
            auctionId,
            userId: winningBid.userId,
            bidId: winningBid.id,
            winningAmount: winningBid.amount,
          },
        });
      }

      const resultStatus = winningBid ? "WINNER" : "NO_WINNER";

      await tx.auction.update({
        where: { id: auctionId },
        data: {
          status: "CLOSED",
          resultStatus,
        },
      });

      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action: "AUCTION_CLOSED",
          details: {
            auctionId,
            acceptedBids: bids.length,
            duplicateBids: duplicateBids.length,
            uniqueBids: uniqueBids.length,
            resultStatus,
            winnerId: winner?.userId ?? null,
            winningBidId: winner?.bidId ?? null,
            duplicateFeePolicy: auction.duplicateFeePolicy,
          },
        },
      });

      return {
        resultStatus,
        totalBids: bids.length,
        duplicateBids: duplicateBids.length,
        uniqueBids: uniqueBids.length,
        winner,
      };
    });

    return NextResponse.json({
      success: true,
      message: result.winner
        ? "Auction closed and winner declared."
        : "Auction closed without a winner.",
      result,
    });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, string> = {
        AUCTION_NOT_FOUND: "Auction not found.",
        ALREADY_CLOSED: "This auction is already closed.",
        AUCTION_CANCELLED: "This auction was cancelled.",
        AUCTION_NOT_ENDED: "The auction closing time has not arrived.",
      };

      if (messages[error.message]) {
        return NextResponse.json(
          { message: messages[error.message] },
          { status: 400 }
        );
      }
    }

    console.error("Auction closing error:", error);

    return NextResponse.json(
      { message: "Unable to close auction." },
      { status: 500 }
    );
  }
}
