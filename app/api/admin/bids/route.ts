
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
    const bids = await prisma.bid.findMany({
      select: {
        id: true,
        amount: true,
        status: true,
        createdAt: true,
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
            participationFee: true,
            product: {
              select: {
                name: true,
              },
            },
          },
        },
        feeTransaction: {
          select: {
            amount: true,
            type: true,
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
    console.error("Admin bids retrieval error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve bids." },
      { status: 500 }
    );
  }
}
