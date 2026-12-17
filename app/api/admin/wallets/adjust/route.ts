
import { NextResponse } from "next/server";
import { Prisma, WalletTransactionType } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();

    const userId = String(body.userId ?? "").trim();
    const requestedType = String(body.type ?? "");
    const reason = String(body.reason ?? "").trim();
    const amountInput = String(body.amount ?? "");

    if (
      !userId ||
      !["ADMIN_CREDIT", "ADMIN_DEBIT"].includes(requestedType)
    ) {
      return NextResponse.json(
        { message: "Valid userId and transaction type are required." },
        { status: 400 }
      );
    }

    if (!reason) {
      return NextResponse.json(
        { message: "A reason is required." },
        { status: 400 }
      );
    }

    if (!/^\d+(\.\d{1,2})?$/.test(amountInput)) {
      return NextResponse.json(
        { message: "Enter a valid amount with up to 2 decimal places." },
        { status: 400 }
      );
    }

    const amount = new Prisma.Decimal(amountInput);

    if (!amount.isFinite() || amount.lte(0)) {
      return NextResponse.json(
        { message: "Amount must be greater than zero." },
        { status: 400 }
      );
    }

    const type: WalletTransactionType =
      requestedType === "ADMIN_CREDIT"
        ? "ADMIN_CREDIT"
        : "ADMIN_DEBIT";

    const result = await prisma.$transaction(async (tx) => {
      const client = await tx.user.findFirst({
        where: { id: userId, role: "CLIENT" },
        select: { id: true },
      });

      if (!client) throw new Error("CLIENT_NOT_FOUND");

      const wallet = await tx.wallet.findUnique({
        where: { userId },
      });

      if (!wallet) throw new Error("WALLET_NOT_FOUND");

      if (type === "ADMIN_CREDIT") {
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: amount } },
        });
      } else {
        const debit = await tx.wallet.updateMany({
          where: {
            id: wallet.id,
            balance: { gte: amount },
          },
          data: { balance: { decrement: amount } },
        });

        if (debit.count === 0) {
          throw new Error("INSUFFICIENT_BALANCE");
        }
      }

      const currentWallet = await tx.wallet.findUniqueOrThrow({
        where: { id: wallet.id },
      });

      const transaction = await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          userId,
          adminId: admin.id,
          amount:
            type === "ADMIN_CREDIT" ? amount : amount.negated(),
          type,
          reason,
          reference: `ADMIN-${crypto.randomUUID()}`,
        },
      });

      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action: type,
          details: {
            userId,
            amount: amount.toString(),
            reason,
            transactionId: transaction.id,
          },
        },
      });

      return { wallet: currentWallet, transaction };
    });

    return NextResponse.json({
      success: true,
      message: "Wallet updated successfully.",
      balance: result.wallet.balance,
      transaction: result.transaction,
    });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, string> = {
        CLIENT_NOT_FOUND: "Client not found.",
        WALLET_NOT_FOUND: "Client wallet not found.",
        INSUFFICIENT_BALANCE: "Client has insufficient wallet balance.",
      };

      if (messages[error.message]) {
        return NextResponse.json(
          { message: messages[error.message] },
          { status: 400 }
        );
      }
    }

    console.error("Wallet adjustment error:", error);

    return NextResponse.json(
      { message: "Unable to adjust wallet." },
      { status: 500 }
    );
  }
}
