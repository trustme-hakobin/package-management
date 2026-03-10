"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MapPin, Clock, User, Trash2 } from "lucide-react";
import { PackageStatusBadge } from "@/components/PackageStatusBadge";
import { QRCodeDisplay } from "@/components/QRCodeDisplay";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { PackageStatus, ScanType } from "@prisma/client";

const SCAN_TYPE_LABELS: Record<ScanType, string> = {
  PICKUP: "集荷",
  TRANSIT: "通過",
  OUT_FOR_DELIVERY: "配達開始",
  DELIVERED: "配達完了",
  RETURNED: "持戻り",
};

interface ScanRecord {
  id: string;
  scanType: ScanType;
  locationName: string | null;
  latitude: number | null;
  longitude: number | null;
  scannedBy: string | null;
  notes: string | null;
  scannedAt: string;
}

interface PackageDetail {
  id: string;
  slipNumber: string;
  status: PackageStatus;
  weightKg: number | null;
  sizeClass: string | null;
  estimatedDeliveryDate: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  sender: { id: string; name: string; phone: string | null; address: string | null };
  recipient: { id: string; name: string; phone: string | null; address: string | null };
  scans: ScanRecord[];
}

const SIZE_LABELS: Record<string, string> = {
  SIZE_60: "60サイズ",
  SIZE_80: "80サイズ",
  SIZE_100: "100サイズ",
  SIZE_120: "120サイズ",
  SIZE_140: "140サイズ",
  SIZE_160: "160サイズ",
};

export default function PackageDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [pkg, setPkg] = useState<PackageDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const fetchPackage = useCallback(async () => {
    const res = await fetch(`/api/packages/${id}`);
    if (res.ok) {
      setPkg(await res.json());
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchPackage();
  }, [fetchPackage]);

  const handleDelete = async () => {
    if (!confirm("この荷物を削除しますか？")) return;
    setDeleting(true);
    await fetch(`/api/packages/${id}`, { method: "DELETE" });
    router.push("/packages");
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-400">読み込み中...</div>;
  }

  if (!pkg) {
    return (
      <div className="text-center py-12 text-gray-400">
        荷物が見つかりません
        <div className="mt-4">
          <Link href="/packages" className="text-blue-600 hover:underline text-sm">
            荷物一覧に戻る
          </Link>
        </div>
      </div>
    );
  }

  const deliveredScan = pkg.scans.find((scan) => scan.scanType === "DELIVERED");
  const hasDeliveredCoords =
    deliveredScan?.latitude !== null && deliveredScan?.latitude !== undefined &&
    deliveredScan?.longitude !== null && deliveredScan?.longitude !== undefined;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/packages" className="text-gray-400 hover:text-gray-600">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">荷物詳細</h1>
            <p className="font-mono text-sm text-gray-500">{pkg.slipNumber}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <PackageStatusBadge status={pkg.status} />
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex items-center gap-1.5 px-3 py-2 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 text-sm disabled:opacity-50"
          >
            <Trash2 size={14} />
            削除
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* 左カラム: 詳細情報 */}
        <div className="col-span-2 space-y-4">
          {/* 送り主・受取人 */}
          <div className="bg-white rounded-xl shadow-sm border p-5 grid grid-cols-2 gap-6">
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                送り主
              </h2>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <User size={14} className="text-gray-400" />
                  <Link href={`/customers/${pkg.sender.id}`} className="font-medium text-blue-600 hover:underline">
                    {pkg.sender.name}
                  </Link>
                </div>
                {pkg.sender.phone && (
                  <p className="text-sm text-gray-600 pl-5">{pkg.sender.phone}</p>
                )}
                {pkg.sender.address && (
                  <p className="text-sm text-gray-600 pl-5">{pkg.sender.address}</p>
                )}
              </div>
            </div>
            <div>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                受取人
              </h2>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <User size={14} className="text-gray-400" />
                  <Link href={`/customers/${pkg.recipient.id}`} className="font-medium text-blue-600 hover:underline">
                    {pkg.recipient.name}
                  </Link>
                </div>
                {pkg.recipient.phone && (
                  <p className="text-sm text-gray-600 pl-5">{pkg.recipient.phone}</p>
                )}
                {pkg.recipient.address && (
                  <p className="text-sm text-gray-600 pl-5">{pkg.recipient.address}</p>
                )}
              </div>
            </div>
          </div>

          {/* 荷物情報 */}
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              荷物情報
            </h2>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-gray-500 text-xs mb-0.5">重量</p>
                <p className="font-medium">{pkg.weightKg ? `${pkg.weightKg} kg` : "-"}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs mb-0.5">サイズ</p>
                <p className="font-medium">{pkg.sizeClass ? SIZE_LABELS[pkg.sizeClass] || pkg.sizeClass : "-"}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs mb-0.5">配達希望日</p>
                <p className="font-medium">
                  {pkg.estimatedDeliveryDate
                    ? format(new Date(pkg.estimatedDeliveryDate), "M月d日", { locale: ja })
                    : "-"}
                </p>
              </div>
            </div>
            {pkg.notes && (
              <div className="mt-3 pt-3 border-t">
                <p className="text-gray-500 text-xs mb-0.5">備考</p>
                <p className="text-sm text-gray-700">{pkg.notes}</p>
              </div>
            )}
          </div>

          {/* 配達完了位置 */}
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              配達完了位置
            </h2>
            {!deliveredScan ? (
              <p className="text-sm text-gray-400">配達完了スキャンがまだありません</p>
            ) : (
              <div className="space-y-3">
                <div className="text-sm text-gray-700 space-y-1">
                  <p>
                    <span className="text-gray-500">完了時刻：</span>
                    {format(new Date(deliveredScan.scannedAt), "M/d HH:mm", { locale: ja })}
                  </p>
                  {deliveredScan.locationName && (
                    <p>
                      <span className="text-gray-500">場所名：</span>
                      {deliveredScan.locationName}
                    </p>
                  )}
                  {hasDeliveredCoords && (
                    <p className="font-mono text-xs text-gray-500">
                      {deliveredScan.latitude}, {deliveredScan.longitude}
                    </p>
                  )}
                </div>
                {hasDeliveredCoords ? (
                  <>
                    <div className="rounded-lg overflow-hidden border">
                      <iframe
                        title="配達完了位置地図"
                        src={`https://maps.google.com/maps?q=${deliveredScan.latitude},${deliveredScan.longitude}&z=16&output=embed`}
                        className="w-full h-56"
                        loading="lazy"
                      />
                    </div>
                    <a
                      href={`https://www.google.com/maps?q=${deliveredScan.latitude},${deliveredScan.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:underline"
                    >
                      <MapPin size={14} />
                      Googleマップで開く
                    </a>
                  </>
                ) : (
                  <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                    配達完了位置の座標が保存されていません
                  </p>
                )}
              </div>
            )}
          </div>

          {/* スキャン履歴 */}
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
              スキャン履歴
            </h2>
            {pkg.scans.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">スキャン記録がありません</p>
            ) : (
              <div className="space-y-3">
                {pkg.scans.map((scan, idx) => (
                  <div key={scan.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className={`w-3 h-3 rounded-full mt-1 ${
                        idx === 0 ? "bg-blue-500" : "bg-gray-300"
                      }`} />
                      {idx < pkg.scans.length - 1 && (
                        <div className="w-0.5 bg-gray-200 flex-1 mt-1" />
                      )}
                    </div>
                    <div className="pb-3 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-sm font-medium">
                          {SCAN_TYPE_LABELS[scan.scanType]}
                        </span>
                        <span className="text-xs text-gray-400">
                          {format(new Date(scan.scannedAt), "M/d HH:mm", { locale: ja })}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        {scan.locationName && (
                          <span className="flex items-center gap-1">
                            <MapPin size={11} />
                            {scan.locationName}
                          </span>
                        )}
                        {scan.scannedBy && (
                          <span className="flex items-center gap-1">
                            <User size={11} />
                            {scan.scannedBy}
                          </span>
                        )}
                        {scan.latitude !== null && scan.latitude !== undefined && scan.longitude !== null && scan.longitude !== undefined && (
                          <a
                            href={`https://www.google.com/maps?q=${scan.latitude},${scan.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-500 hover:underline"
                          >
                            地図で見る
                          </a>
                        )}
                      </div>
                      {scan.notes && (
                        <p className="text-xs text-gray-500 mt-0.5">{scan.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 pt-3 border-t">
              <Link
                href={`/scan?slip=${pkg.slipNumber}`}
                className="text-sm text-blue-600 hover:underline flex items-center gap-1"
              >
                <Clock size={14} />
                スキャンを記録する
              </Link>
            </div>
          </div>
        </div>

        {/* 右カラム: QRコード */}
        <div>
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
              QRコード / 伝票
            </h2>
            <QRCodeDisplay
              slipNumber={pkg.slipNumber}
              senderName={pkg.sender.name}
              recipientName={pkg.recipient.name}
              recipientAddress={pkg.recipient.address || undefined}
            />
          </div>
          <div className="mt-4 text-xs text-gray-400 text-center">
            登録: {format(new Date(pkg.createdAt), "M/d HH:mm", { locale: ja })}
          </div>
        </div>
      </div>
    </div>
  );
}
