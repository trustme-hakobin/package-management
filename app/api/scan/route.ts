import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PackageStatus, ScanType } from "@prisma/client";

const SCAN_TYPE_TO_STATUS: Record<ScanType, PackageStatus> = {
  PICKUP: PackageStatus.PICKUP_SCANNED,
  TRANSIT: PackageStatus.IN_TRANSIT,
  OUT_FOR_DELIVERY: PackageStatus.OUT_FOR_DELIVERY,
  DELIVERED: PackageStatus.DELIVERED,
  RETURNED: PackageStatus.RETURNED,
};

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { slipNumber, scanType, locationName, latitude, longitude, scannedBy, notes } = body;

  if (!slipNumber || !scanType) {
    return NextResponse.json({ error: "伝票番号とスキャン種別は必須です" }, { status: 400 });
  }

  const pkg = await prisma.package.findUnique({ where: { slipNumber } });
  if (!pkg) {
    return NextResponse.json({ error: `伝票番号 ${slipNumber} の荷物が見つかりません` }, { status: 404 });
  }

  const newStatus = SCAN_TYPE_TO_STATUS[scanType as ScanType];

  const [scan] = await prisma.$transaction([
    prisma.scanHistory.create({
      data: {
        packageId: pkg.id,
        scanType: scanType as ScanType,
        locationName: locationName || null,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        scannedBy: scannedBy || null,
        notes: notes || null,
      },
    }),
    prisma.package.update({
      where: { id: pkg.id },
      data: { status: newStatus },
    }),
  ]);

  return NextResponse.json({
    success: true,
    scan,
    slipNumber,
    newStatus,
    message: `伝票番号 ${slipNumber} のスキャンを記録しました`,
  });
}
