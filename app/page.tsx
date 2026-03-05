import Link from "next/link";
import { Package, TrendingUp, Truck, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { PackageStatusBadge } from "@/components/PackageStatusBadge";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { PackageStatus } from "@prisma/client";

async function getDashboardData() {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/dashboard`,
    { cache: "no-store" }
  );
  if (!res.ok) return null;
  return res.json();
}

const STATUS_ICONS = {
  REGISTERED: Clock,
  PICKUP_SCANNED: Package,
  IN_TRANSIT: Truck,
  OUT_FOR_DELIVERY: Truck,
  DELIVERED: CheckCircle,
  RETURNED: AlertCircle,
};

const STATUS_LABELS: Record<string, string> = {
  REGISTERED: "登録済み",
  PICKUP_SCANNED: "集荷済み",
  IN_TRANSIT: "輸送中",
  OUT_FOR_DELIVERY: "配達中",
  DELIVERED: "配達完了",
  RETURNED: "持戻り",
};

interface RecentPackage {
  id: string;
  slipNumber: string;
  status: PackageStatus;
  updatedAt: string;
  recipient: { name: string; address: string | null };
  sender: { name: string };
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  if (!data) {
    return (
      <div className="text-center py-12 text-gray-500">
        データを取得できませんでした
      </div>
    );
  }

  const { today, statusCounts, recentPackages } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">ダッシュボード</h1>
        <Link
          href="/packages/new"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          <Package size={16} />
          新規荷物登録
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-500">今日の受付</span>
            <Package size={20} className="text-blue-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{today.total}</p>
          <p className="text-xs text-gray-400 mt-1">件</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-500">今日の配達完了</span>
            <CheckCircle size={20} className="text-green-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{today.delivered}</p>
          <p className="text-xs text-gray-400 mt-1">件</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-500">配達完了率</span>
            <TrendingUp size={20} className="text-orange-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">{today.rate}</p>
          <p className="text-xs text-gray-400 mt-1">%</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">ステータス別件数（全期間）</h2>
        <div className="grid grid-cols-3 gap-3">
          {Object.entries(statusCounts).map(([status, count]) => {
            const Icon = STATUS_ICONS[status as keyof typeof STATUS_ICONS];
            return (
              <Link
                key={status}
                href={`/packages?status=${status}`}
                className="flex items-center gap-3 p-3 rounded-lg border hover:bg-gray-50 transition-colors"
              >
                <Icon size={18} className="text-gray-400 shrink-0" />
                <div>
                  <p className="text-xs text-gray-500">{STATUS_LABELS[status]}</p>
                  <p className="text-xl font-bold text-gray-900">{count as number}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h2 className="text-sm font-semibold text-gray-700">直近の荷物</h2>
          <Link href="/packages" className="text-sm text-blue-600 hover:underline">
            すべて表示
          </Link>
        </div>
        <div className="divide-y">
          {recentPackages.map((pkg: RecentPackage) => (
            <Link
              key={pkg.id}
              href={`/packages/${pkg.id}`}
              className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 transition-colors"
            >
              <div className="font-mono text-xs text-gray-500 w-36 shrink-0">
                {pkg.slipNumber}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{pkg.recipient.name}</p>
                <p className="text-xs text-gray-500 truncate">{pkg.recipient.address}</p>
              </div>
              <PackageStatusBadge status={pkg.status} />
              <span className="text-xs text-gray-400 shrink-0">
                {format(new Date(pkg.updatedAt), "MM/dd HH:mm", { locale: ja })}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
