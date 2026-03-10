"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { Plus, Search, Package } from "lucide-react";
import { PackageStatusBadge } from "@/components/PackageStatusBadge";
import { PackageStatus } from "@prisma/client";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { useSearchParams } from "next/navigation";

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "すべて" },
  { value: "REGISTERED", label: "登録済み" },
  { value: "PICKUP_SCANNED", label: "集荷済み" },
  { value: "IN_TRANSIT", label: "輸送中" },
  { value: "OUT_FOR_DELIVERY", label: "配達中" },
  { value: "DELIVERED", label: "配達完了" },
  { value: "RETURNED", label: "持戻り" },
];

interface PackageItem {
  id: string;
  slipNumber: string;
  status: PackageStatus;
  createdAt: string;
  estimatedDeliveryDate: string | null;
  sender: { name: string };
  recipient: { name: string; address: string | null };
  scans: {
    scannedAt: string;
    scanType: string;
    latitude?: number | null;
    longitude?: number | null;
    locationName?: string | null;
  }[];
}

function PackagesContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (status) params.set("status", status);
    const res = await fetch(`/api/packages?${params.toString()}`);
    const data = await res.json();
    setPackages(data.packages);
    setTotal(data.total);
    setLoading(false);
  }, [query, status]);

  useEffect(() => {
    const timer = setTimeout(fetchPackages, 300);
    return () => clearTimeout(timer);
  }, [fetchPackages]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">荷物管理</h1>
        <Link
          href="/packages/new"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          <Plus size={16} />
          新規登録
        </Link>
      </div>

      {/* 検索・フィルター */}
      <div className="bg-white rounded-xl shadow-sm border p-4 flex gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="伝票番号・氏名・住所・電話番号で検索..."
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* 件数 */}
      <p className="text-sm text-gray-500">
        {loading ? "検索中..." : `${total}件`}
      </p>

      {/* 一覧テーブル */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-gray-400">
            <Package size={40} className="mx-auto mb-3 opacity-30" />
            読み込み中...
          </div>
        ) : packages.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Package size={40} className="mx-auto mb-3 opacity-30" />
            荷物が見つかりません
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">伝票番号</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">受取人</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">送り主</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">配達予定日</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">ステータス</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">配達完了位置</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">登録日時</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {packages.map((pkg) => {
                const latest = pkg.scans?.[0];
                const showDeliveredLocation =
                  pkg.status === "DELIVERED" &&
                  latest?.scanType === "DELIVERED" &&
                  latest.latitude !== null &&
                  latest.latitude !== undefined &&
                  latest.longitude !== null &&
                  latest.longitude !== undefined;
                return (
                <tr
                  key={pkg.id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => (window.location.href = `/packages/${pkg.id}`)}
                >
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">
                    {pkg.slipNumber}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{pkg.recipient.name}</p>
                    <p className="text-xs text-gray-500 truncate max-w-40">{pkg.recipient.address}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{pkg.sender.name}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {pkg.estimatedDeliveryDate
                      ? format(new Date(pkg.estimatedDeliveryDate), "M/d", { locale: ja })
                      : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <PackageStatusBadge status={pkg.status} />
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {showDeliveredLocation ? (
                      <a
                        href={`https://www.google.com/maps?q=${latest.latitude},${latest.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        地図で確認
                      </a>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {format(new Date(pkg.createdAt), "M/d HH:mm", { locale: ja })}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default function PackagesPage() {
  return (
    <Suspense fallback={<div className="text-center py-12 text-gray-400">読み込み中...</div>}>
      <PackagesContent />
    </Suspense>
  );
}
