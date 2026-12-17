
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const { userId } = await params;

    const client = await prisma.user.findFirst({
      where: {
        id: userId,
        role: "CLIENT",
      },
      select: { id: true },
    });

    if (!client) {
      return NextResponse.json(
        { message: "Client not found." },
        { status: 404 }
      );
    }

    const transactions = await prisma.walletTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        type: true,
        amount: true,
        reason: true,
        createdAt: true,
        reference: true,
      },
    });

    return NextResponse.json({
      success: true,
      transactions: transactions.map((transaction) => ({
        ...transaction,
        description: transaction.reason,
      })),
    });
  } catch (error) {
    console.error("Admin wallet history error:", error);

    return NextResponse.json(
      { message: "Unable to load transaction history." },
      { status: 500 }
    );
  }
}
