
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const now = new Date();

    const auctions = await prisma.auction.findMany({
      where: {
        status: {
          in: ["SCHEDULED", "LIVE", "CLOSED"],
        },
      },
      select: {
        id: true,
        participationFee: true,
        minimumBid: true,
        maximumBid: true,
        startsAt: true,
        endsAt: true,
        status: true,
        resultStatus: true,
        product: {
          select: {
            id: true,
            name: true,
            description: true,
            imageUrl: true,
            condition: true,
          },
        },
        _count: {
          select: {
            bids: true,
          },
        },
        bids: {
          select: {
            userId: true,
          },
          distinct: ["userId"],
        },
        winner: {
          select: {
            winningAmount: true,
            announcedAt: true,
            user: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        startsAt: "asc",
      },
    });

    const updatedAuctions = auctions.map((auction) => ({
      ...auction,
      status:
        auction.status === "SCHEDULED" && auction.startsAt <= now
          ? "STARTING"
          : auction.status,
      bidCount: auction._count.bids,
      bidderCount: auction.bids.length,
      _count: undefined,
      bids: undefined,
    }));

    return NextResponse.json({
      success: true,
      total: updatedAuctions.length,
      auctions: updatedAuctions,
    });
  } catch (error) {
    console.error("Public auction listing error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve auctions." },
      { status: 500 }
    );
  }
}
