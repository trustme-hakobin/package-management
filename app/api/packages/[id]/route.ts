import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const pkg = await prisma.package.findUnique({
    where: { id },
    include: {
      sender: true,
      recipient: true,
      scans: { orderBy: { scannedAt: "desc" } },
    },
  });

  if (!pkg) {
    return NextResponse.json({ error: "荷物が見つかりません" }, { status: 404 });
  }

  return NextResponse.json(pkg);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { status, weightKg, sizeClass, estimatedDeliveryDate, notes } = body;

  const pkg = await prisma.package.update({
    where: { id },
    data: {
      ...(status && { status }),
      ...(weightKg !== undefined && { weightKg: parseFloat(weightKg) }),
      ...(sizeClass !== undefined && { sizeClass }),
      ...(estimatedDeliveryDate !== undefined && {
        estimatedDeliveryDate: estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : null,
      }),
      ...(notes !== undefined && { notes }),
    },
    include: {
      sender: true,
      recipient: true,
    },
  });

  return NextResponse.json(pkg);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  await prisma.package.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
