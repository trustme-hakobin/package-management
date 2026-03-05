import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateSlipNumber } from "@/lib/slip-generator";
import { PackageStatus } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const status = searchParams.get("status") as PackageStatus | null;
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  const where = {
    AND: [
      q
        ? {
            OR: [
              { slipNumber: { contains: q, mode: "insensitive" as const } },
              {
                sender: {
                  OR: [
                    { name: { contains: q, mode: "insensitive" as const } },
                    { phone: { contains: q, mode: "insensitive" as const } },
                    { address: { contains: q, mode: "insensitive" as const } },
                  ],
                },
              },
              {
                recipient: {
                  OR: [
                    { name: { contains: q, mode: "insensitive" as const } },
                    { phone: { contains: q, mode: "insensitive" as const } },
                    { address: { contains: q, mode: "insensitive" as const } },
                  ],
                },
              },
            ],
          }
        : {},
      status ? { status } : {},
    ],
  };

  const [packages, total] = await Promise.all([
    prisma.package.findMany({
      where,
      include: {
        sender: true,
        recipient: true,
        scans: { orderBy: { scannedAt: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.package.count({ where }),
  ]);

  return NextResponse.json({ packages, total, page, limit });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { senderId, recipientId, weightKg, sizeClass, estimatedDeliveryDate, notes } = body;

  if (!senderId || !recipientId) {
    return NextResponse.json({ error: "送り主と受取人は必須です" }, { status: 400 });
  }

  const slipNumber = await generateSlipNumber();

  const pkg = await prisma.package.create({
    data: {
      slipNumber,
      senderId,
      recipientId,
      weightKg: weightKg ? parseFloat(weightKg) : null,
      sizeClass: sizeClass || null,
      estimatedDeliveryDate: estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : null,
      notes: notes || null,
    },
    include: {
      sender: true,
      recipient: true,
    },
  });

  return NextResponse.json(pkg, { status: 201 });
}
