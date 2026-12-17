import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const winners = await prisma.winner.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        auction: {
          select: {
            id: true,
            status: true,
            resultStatus: true,
            endsAt: true,
            product: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
          },
        },
        bid: {
          select: {
            id: true,
            amount: true,
          },
        },
      },
      orderBy: {
        announcedAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      total: winners.length,
      winners,
    });
  } catch (error) {
    console.error("Winner listing error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve auction winners." },
      { status: 500 }
    );
  }
}
