import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const client = await requireClient();

  if (!client) {
    return NextResponse.json(
      { message: "Client authentication required." },
      { status: 401 }
    );
  }

  try {
    const winners = await prisma.winner.findMany({
      where: {
        userId: client.id,
        notifiedAt: {
          not: null,
        },
      },
      select: {
        id: true,
        winningAmount: true,
        announcedAt: true,
        notifiedAt: true,
        auction: {
          select: {
            id: true,
            startsAt: true,
            endsAt: true,
            minimumBid: true,
            maximumBid: true,
            product: {
              select: {
                name: true,
                imageUrl: true,
                description: true,
                condition: true,
              },
            },
          },
        },
      },
      orderBy: {
        notifiedAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      total: winners.length,
      winners,
    });
  } catch (error) {
    console.error("Client winner notification error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve winner notifications." },
      { status: 500 }
    );
  }
}
