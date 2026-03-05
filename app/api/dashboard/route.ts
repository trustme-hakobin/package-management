import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PackageStatus } from "@prisma/client";

export async function GET() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [
    todayPackages,
    todayDelivered,
    statusCounts,
    recentPackages,
  ] = await Promise.all([
    prisma.package.count({
      where: { createdAt: { gte: today, lt: tomorrow } },
    }),
    prisma.package.count({
      where: {
        status: PackageStatus.DELIVERED,
        updatedAt: { gte: today, lt: tomorrow },
      },
    }),
    prisma.package.groupBy({
      by: ["status"],
      _count: { status: true },
    }),
    prisma.package.findMany({
      take: 10,
      orderBy: { updatedAt: "desc" },
      include: {
        sender: { select: { name: true } },
        recipient: { select: { name: true, address: true } },
        scans: { orderBy: { scannedAt: "desc" }, take: 1 },
      },
    }),
  ]);

  const statusMap = Object.fromEntries(
    statusCounts.map((s) => [s.status, s._count.status])
  );

  return NextResponse.json({
    today: {
      total: todayPackages,
      delivered: todayDelivered,
      rate: todayPackages > 0 ? Math.round((todayDelivered / todayPackages) * 100) : 0,
    },
    statusCounts: {
      REGISTERED: statusMap.REGISTERED || 0,
      PICKUP_SCANNED: statusMap.PICKUP_SCANNED || 0,
      IN_TRANSIT: statusMap.IN_TRANSIT || 0,
      OUT_FOR_DELIVERY: statusMap.OUT_FOR_DELIVERY || 0,
      DELIVERED: statusMap.DELIVERED || 0,
      RETURNED: statusMap.RETURNED || 0,
    },
    recentPackages,
  });
}
