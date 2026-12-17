
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { requireClient } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  request: Request,
  { params }: RouteContext
) {
  const client = await requireClient();

  if (!client) {
    return NextResponse.json(
      { message: "Client authentication required." },
      { status: 403 }
    );
  }

  try {
    const { id: auctionId } = await params;
    const body = await request.json();
    const amountInput = String(body.amount ?? "");

    if (!/^\d+(\.\d{1,2})?$/.test(amountInput)) {
      return NextResponse.json(
        { message: "Enter a valid bid amount with up to 2 decimal places." },
        { status: 400 }
      );
    }

    const bidAmount = new Prisma.Decimal(amountInput);

    if (!bidAmount.isFinite() || bidAmount.lte(0)) {
      return NextResponse.json(
        { message: "Bid amount must be greater than zero." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // Lock the auction row to prevent bidding and closing from racing.
      const lockedAuctions = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id"
        FROM "Auction"
        WHERE "id" = ${auctionId}
        FOR UPDATE
      `;

      if (lockedAuctions.length === 0) {
        throw new Error("AUCTION_NOT_FOUND");
      }

      const auction = await tx.auction.findUniqueOrThrow({
        where: { id: auctionId },
      });

      const now = new Date();

      if (now < auction.startsAt) {
        throw new Error("AUCTION_NOT_STARTED");
      }

      if (now >= auction.endsAt) {
        throw new Error("AUCTION_ENDED");
      }

      if (
        auction.status !== "LIVE" &&
        auction.status !== "SCHEDULED"
      ) {
        throw new Error("AUCTION_NOT_AVAILABLE");
      }

      if (
        bidAmount.lt(auction.minimumBid) ||
        bidAmount.gt(auction.maximumBid)
      ) {
        throw new Error("BID_OUT_OF_RANGE");
      }

      // Activate a scheduled auction when its start time arrives.
      if (auction.status === "SCHEDULED") {
        await tx.auction.update({
          where: { id: auctionId },
          data: { status: "LIVE" },
        });
      }

      // Atomically deduct the participation fee.
      const walletUpdate = await tx.wallet.updateMany({
        where: {
          userId: client.id,
          balance: { gte: auction.participationFee },
        },
        data: {
          balance: { decrement: auction.participationFee },
        },
      });

      if (walletUpdate.count === 0) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      const wallet = await tx.wallet.findUniqueOrThrow({
        where: { userId: client.id },
      });

      // Record the fee in the wallet ledger.
      const feeTransaction = await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          userId: client.id,
          amount: auction.participationFee.negated(),
          type: "BID_FEE",
          reason: `Participation fee for auction ${auctionId}`,
          reference: `BID-FEE-${crypto.randomUUID()}`,
        },
      });

      // Record the accepted bid.
      const bid = await tx.bid.create({
        data: {
          auctionId,
          userId: client.id,
          amount: bidAmount,
          feeTransactionId: feeTransaction.id,
          status: "ACCEPTED",
        },
        select: {
          id: true,
          amount: true,
          status: true,
          createdAt: true,
        },
      });

      return {
        bid,
        remainingBalance: wallet.balance,
        participationFee: auction.participationFee,
      };
    });

    return NextResponse.json(
      {
        success: true,
        message: "Bid submitted successfully.",
        bid: result.bid,
        participationFee: result.participationFee,
        remainingBalance: result.remainingBalance,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, string> = {
        AUCTION_NOT_FOUND: "Auction not found.",
        AUCTION_NOT_STARTED: "This auction has not started yet.",
        AUCTION_ENDED: "This auction has already ended.",
        AUCTION_NOT_AVAILABLE: "This auction is not available for bidding.",
        BID_OUT_OF_RANGE: "Your bid is outside the permitted bid range.",
        INSUFFICIENT_BALANCE: "Your wallet balance is insufficient.",
      };

      if (messages[error.message]) {
        return NextResponse.json(
          { message: messages[error.message] },
          { status: 400 }
        );
      }
    }

    console.error("Bid submission error:", error);

    return NextResponse.json(
      { message: "Unable to submit bid." },
      { status: 500 }
    );
  }
}
