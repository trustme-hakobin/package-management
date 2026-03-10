import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PackageStatus, ScanType } from "@prisma/client";
import { parseAndVerifyQrPayload } from "@/lib/qr-token";

const SCAN_TYPE_TO_STATUS: Record<ScanType, PackageStatus> = {
  PICKUP: PackageStatus.PICKUP_SCANNED,
  TRANSIT: PackageStatus.IN_TRANSIT,
  OUT_FOR_DELIVERY: PackageStatus.OUT_FOR_DELIVERY,
  DELIVERED: PackageStatus.DELIVERED,
  RETURNED: PackageStatus.RETURNED,
};

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { qrData, slipNumber, scanType, locationName, latitude, longitude, scannedBy, notes, forceTakeover } = body;

  if (!scanType) {
    return NextResponse.json({ error: "スキャン種別は必須です" }, { status: 400 });
  }
  if (!qrData && !slipNumber) {
    return NextResponse.json({ error: "QRデータが必要です" }, { status: 400 });
  }

  let resolvedSlip = String(slipNumber || "").trim();
  const rawQr = String(qrData || slipNumber || "").trim();
  if (rawQr) {
    const parsed = parseAndVerifyQrPayload(rawQr);
    if (!parsed.ok || !parsed.slipNumber) {
      const allowPlain = String(process.env.ALLOW_PLAIN_SLIP_SCAN || "").toLowerCase() === "true";
      if (!allowPlain) {
        return NextResponse.json(
          {
            error: "自社発行QRではありません",
            code: "INVALID_QR",
            reason: parsed.reason,
          },
          { status: 400 }
        );
      }
    } else {
      resolvedSlip = parsed.slipNumber;
    }
  }
  if (!resolvedSlip) {
    return NextResponse.json({ error: "伝票番号の解決に失敗しました" }, { status: 400 });
  }

  const pkg = await prisma.package.findUnique({
    where: { slipNumber: resolvedSlip },
    include: {
      scans: {
        orderBy: { scannedAt: "desc" },
        take: 20,
      },
    },
  });
  if (!pkg) {
    return NextResponse.json({ error: `伝票番号 ${resolvedSlip} の荷物が見つかりません` }, { status: 404 });
  }

  const parsedType = scanType as ScanType;
  const newStatus = SCAN_TYPE_TO_STATUS[parsedType];
  if (!newStatus) {
    return NextResponse.json({ error: "不正なスキャン種別です" }, { status: 400 });
  }

  const latestPickup = pkg.scans.find((s) => s.scanType === ScanType.PICKUP);
  const alreadyDelivered = pkg.status === PackageStatus.DELIVERED || pkg.scans.some((s) => s.scanType === ScanType.DELIVERED);
  const actor = String(scannedBy || "").trim() || null;

  if (parsedType === ScanType.PICKUP) {
    if (alreadyDelivered) {
      return NextResponse.json({ error: "配達完了済みのため持出できません", code: "ALREADY_DELIVERED" }, { status: 409 });
    }
    const activePickupStatus =
      pkg.status === PackageStatus.PICKUP_SCANNED
      || pkg.status === PackageStatus.IN_TRANSIT
      || pkg.status === PackageStatus.OUT_FOR_DELIVERY;

    // REGISTERED / RETURNED は再持出を許可
    if (activePickupStatus) {
      if (latestPickup?.scannedBy && actor && latestPickup.scannedBy !== actor) {
        if (!forceTakeover) {
          return NextResponse.json(
            {
              error: `他のドライバー(${latestPickup.scannedBy})が持出中です。引き継ぎますか？`,
              code: "NEED_TAKEOVER_CONFIRMATION",
              heldBy: latestPickup.scannedBy,
            },
            { status: 409 }
          );
        }
      }
      if (latestPickup?.scannedBy && latestPickup.scannedBy === actor) {
        return NextResponse.json({ error: "同じドライバーによる持出重複です", code: "DUPLICATE_PICKUP" }, { status: 409 });
      }
    }
  }

  if (parsedType === ScanType.DELIVERED) {
    if (alreadyDelivered) {
      return NextResponse.json({ error: "同じQRの配達完了は1回のみです", code: "DUPLICATE_DELIVERY" }, { status: 409 });
    }
    if (!latestPickup) {
      return NextResponse.json({ error: "先に持出スキャンを実施してください", code: "PICKUP_REQUIRED" }, { status: 409 });
    }
  }

  const [scan] = await prisma.$transaction([
    prisma.scanHistory.create({
      data: {
        packageId: pkg.id,
        scanType: parsedType,
        locationName: locationName || null,
        latitude: latitude !== undefined && latitude !== null ? Number(latitude) : null,
        longitude: longitude !== undefined && longitude !== null ? Number(longitude) : null,
        scannedBy: actor,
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
    slipNumber: resolvedSlip,
    newStatus,
    message: `伝票番号 ${resolvedSlip} のスキャンを記録しました`,
  });
}
