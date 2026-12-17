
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
    const wallet = await prisma.wallet.findUnique({
      where: {
        userId: client.id,
      },
      select: {
        balance: true,
        transactions: {
          orderBy: {
            createdAt: "desc",
          },
          select: {
            id: true,
            amount: true,
            type: true,
            reason: true,
            reference: true,
            createdAt: true,
          },
        },
      },
    });

    if (!wallet) {
      return NextResponse.json(
        { message: "Wallet not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      balance: wallet.balance,
      transactions: wallet.transactions,
    });
  } catch (error) {
    console.error("Client wallet error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve wallet information." },
      { status: 500 }
    );
  }
}
