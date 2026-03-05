import { prisma } from "./prisma";

export async function generateSlipNumber(): Promise<string> {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");

  // 当日分の最大連番を取得
  const latestPackage = await prisma.package.findFirst({
    where: {
      slipNumber: {
        startsWith: dateStr,
      },
    },
    orderBy: {
      slipNumber: "desc",
    },
  });

  let sequence = 1;
  if (latestPackage) {
    const currentSeq = parseInt(latestPackage.slipNumber.slice(8), 10);
    sequence = currentSeq + 1;
  }

  const sequenceStr = String(sequence).padStart(8, "0");
  return `${dateStr}${sequenceStr}`;
}

export function formatSlipNumber(slipNumber: string): string {
  // 2026030400000001 → 2026-03-04-00000001
  if (slipNumber.length !== 16) return slipNumber;
  return `${slipNumber.slice(0, 4)}-${slipNumber.slice(4, 6)}-${slipNumber.slice(6, 8)}-${slipNumber.slice(8)}`;
}
