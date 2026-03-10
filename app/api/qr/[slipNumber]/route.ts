import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { buildSignedQrPayload } from "@/lib/qr-token";
import { promises as fs } from "node:fs";
import path from "node:path";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slipNumber: string }> }
) {
  const { slipNumber } = await params;
  const payload = buildSignedQrPayload(slipNumber);
  const qrSize = 300;

  const qrSvg = await QRCode.toString(payload, {
    type: "svg",
    width: qrSize,
    margin: 2,
    errorCorrectionLevel: "H",
    color: { dark: "#000000", light: "#ffffff" },
  });

  let svg = qrSvg;
  try {
    const logoPath = path.join(process.cwd(), "public", "hakobin-logo.png");
    const logoBase64 = await fs.readFile(logoPath, "base64");

    const logoW = 130;
    const logoH = 31;
    const logoX = (qrSize - logoW) / 2;
    const logoY = (qrSize - logoH) / 2;
    const pad = 8;
    const overlay = `
  <rect x="${logoX - pad}" y="${logoY - pad}" width="${logoW + pad * 2}" height="${logoH + pad * 2}" rx="10" ry="10" fill="#ffffff"/>
  <image href="data:image/png;base64,${logoBase64}" x="${logoX}" y="${logoY}" width="${logoW}" height="${logoH}" preserveAspectRatio="xMidYMid meet"/>
`;
    svg = qrSvg.replace("</svg>", `${overlay}</svg>`);
  } catch {
    // ロゴ読み込み失敗時は通常QRを返す
  }

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}
