import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseAndVerifyQrPayload } from "@/lib/qr-token";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const qrData = String(body?.qrData || "").trim();
  if (!qrData) {
    return NextResponse.json({ ok: false, error: "qrData is required" }, { status: 400 });
  }

  const parsed = parseAndVerifyQrPayload(qrData);
  if (!parsed.ok || !parsed.slipNumber) {
    return NextResponse.json({ ok: false, error: "invalid_qr", reason: parsed.reason }, { status: 400 });
  }

  const pkg = await prisma.package.findUnique({
    where: { slipNumber: parsed.slipNumber },
    include: {
      recipient: {
        select: {
          name: true,
          address: true,
          phone: true,
        },
      },
    },
  });
  if (!pkg) {
    return NextResponse.json({ ok: false, error: "package_not_found" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    package: {
      id: pkg.id,
      slipNumber: pkg.slipNumber,
      status: pkg.status,
      recipient: pkg.recipient,
    },
  });
}
