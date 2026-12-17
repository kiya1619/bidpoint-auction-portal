
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.product.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { message: "Product not found." },
        { status: 404 }
      );
    }

    const data: {
      name?: string;
      description?: string;
      imageUrl?: string | null;
      condition?: string | null;
    } = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();

      if (!name || name.length > 150) {
        return NextResponse.json(
          { message: "Product name is required and must be under 150 characters." },
          { status: 400 }
        );
      }

      data.name = name;
    }

    if (body.description !== undefined) {
      const description = String(body.description).trim();

      if (!description || description.length > 5000) {
        return NextResponse.json(
          { message: "Product description is required and must be under 5000 characters." },
          { status: 400 }
        );
      }

      data.description = description;
    }

    if (body.imageUrl !== undefined) {
      const imageUrl = String(body.imageUrl ?? "").trim();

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

      data.imageUrl = imageUrl || null;
    }

    if (body.condition !== undefined) {
      const condition = String(body.condition ?? "").trim();

      if (condition.length > 100) {
        return NextResponse.json(
          { message: "Product condition is too long." },
          { status: 400 }
        );
      }

      data.condition = condition || null;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { message: "No product changes provided." },
        { status: 400 }
      );
    }

    const product = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data,
      });

      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action: "PRODUCT_UPDATED",
          details: {
            productId: id,
            changes: data,
          },
        },
      });

      return updated;
    });

    return NextResponse.json({
      success: true,
      message: "Product updated successfully.",
      product,
    });
  } catch (error) {
    console.error("Product update error:", error);

    return NextResponse.json(
      { message: "Unable to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: RouteContext
) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        _count: {
          select: { auctions: true },
        },
      },
    });

    if (!product) {
      return NextResponse.json(
        { message: "Product not found." },
        { status: 404 }
      );
    }

    if (product._count.auctions > 0) {
      return NextResponse.json(
        {
          message:
            "This product has auction history and cannot be deleted.",
        },
        { status: 409 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.product.delete({
        where: { id },
      });

      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action: "PRODUCT_DELETED",
          details: {
            productId: id,
            productName: product.name,
          },
        },
      });
    });

    return NextResponse.json({
      success: true,
      message: "Product deleted successfully.",
    });
  } catch (error) {
    console.error("Product deletion error:", error);

    return NextResponse.json(
      { message: "Unable to delete product." },
      { status: 500 }
    );
  }
}
