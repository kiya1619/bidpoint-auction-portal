
import { NextResponse } from "next/server";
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

    const name = String(body.name ?? "").trim();
    const description = String(body.description ?? "").trim();
    const imageUrl = String(body.imageUrl ?? "").trim();
    const condition = String(body.condition ?? "").trim();

    if (!name || !description) {
      return NextResponse.json(
        { message: "Product name and description are required." },
        { status: 400 }
      );
    }

    if (name.length > 150 || description.length > 5000) {
      return NextResponse.json(
        { message: "Product name or description is too long." },
        { status: 400 }
      );
    }

    if (
      imageUrl &&
      (
        !/^https?:\/\/.+/i.test(imageUrl) &&
        !/^\/uploads\/[A-Za-z0-9-]+\.(?:jpg|png|webp|gif)$/i.test(imageUrl)
      )
    ) {
      return NextResponse.json(
        { message: "Enter a valid HTTP or HTTPS image URL." },
        { status: 400 }
      );
    }

    if (imageUrl.length > 2048) {
      return NextResponse.json(
        { message: "Image URL is too long." },
        { status: 400 }
      );
    }

    if (condition.length > 100) {
      return NextResponse.json(
        { message: "Product condition is too long." },
        { status: 400 }
      );
    }

    const product = await prisma.product.create({
      data: {
        name,
        description,
        imageUrl: imageUrl || null,
        condition: condition || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        adminId: admin.id,
        action: "PRODUCT_CREATED",
        details: {
          productId: product.id,
          productName: product.name,
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product created successfully.",
        product,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Product creation error:", error);

    return NextResponse.json(
      { message: "Unable to create product." },
      { status: 500 }
    );
  }
}

export async function GET() {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const products = await prisma.product.findMany({
      include: {
        auctions: {
          select: {
            id: true,
            status: true,
            startsAt: true,
            endsAt: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      total: products.length,
      products,
    });
  } catch (error) {
    console.error("Product listing error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve products." },
      { status: 500 }
    );
  }
}
