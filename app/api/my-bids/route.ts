
import { NextResponse } from "next/server";
import { requireClient } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const client = await requireClient();

  if (!client) {
    return NextResponse.json(
      { message: "Client authentication required." },
      { status: 403 }
    );
  }

  try {
    const bids = await prisma.bid.findMany({
      where: {
        userId: client.id,
      },
      select: {
        id: true,
        amount: true,
        status: true,
        createdAt: true,
        auction: {
          select: {
            id: true,
            status: true,
            startsAt: true,
            endsAt: true,
            resultStatus: true,
            product: {
              select: {
                name: true,
                imageUrl: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      total: bids.length,
      bids,
    });
  } catch (error) {
    console.error("Client bid history error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve bid history." },
      { status: 500 }
    );
  }
}
