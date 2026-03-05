"use client";

import { PackageStatus } from "@prisma/client";

const STATUS_CONFIG: Record<
  PackageStatus,
  { label: string; color: string }
> = {
  REGISTERED: { label: "登録済み", color: "bg-gray-100 text-gray-700" },
  PICKUP_SCANNED: { label: "集荷済み", color: "bg-blue-100 text-blue-700" },
  IN_TRANSIT: { label: "輸送中", color: "bg-yellow-100 text-yellow-700" },
  OUT_FOR_DELIVERY: { label: "配達中", color: "bg-orange-100 text-orange-700" },
  DELIVERED: { label: "配達完了", color: "bg-green-100 text-green-700" },
  RETURNED: { label: "持戻り", color: "bg-red-100 text-red-700" },
};

export function PackageStatusBadge({ status }: { status: PackageStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
      {config.label}
    </span>
  );
}

export { STATUS_CONFIG };
