"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Phone, MapPin, Mail, Package, Trash2, Save } from "lucide-react";
import { PackageStatusBadge } from "@/components/PackageStatusBadge";
import { PackageStatus } from "@prisma/client";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

interface CustomerDetail {
  id: string;
  name: string;
  nameKana: string | null;
  phone: string | null;
  postalCode: string | null;
  address: string | null;
  email: string | null;
  sentPackages: Array<{
    id: string;
    slipNumber: string;
    status: PackageStatus;
    createdAt: string;
    recipient: { name: string };
  }>;
  receivedPackages: Array<{
    id: string;
    slipNumber: string;
    status: PackageStatus;
    createdAt: string;
    sender: { name: string };
  }>;
}

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // 編集フォーム
  const [name, setName] = useState("");
  const [nameKana, setNameKana] = useState("");
  const [phone, setPhone] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");

  const fetchCustomer = useCallback(async () => {
    const res = await fetch(`/api/customers/${id}`);
    if (res.ok) {
      const data = await res.json();
      setCustomer(data);
      setName(data.name);
      setNameKana(data.nameKana || "");
      setPhone(data.phone || "");
      setPostalCode(data.postalCode || "");
      setAddress(data.address || "");
      setEmail(data.email || "");
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchCustomer();
  }, [fetchCustomer]);

  const handleSave = async () => {
    setSaving(true);
    const res = await fetch(`/api/customers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, nameKana, phone, postalCode, address, email }),
    });
    if (res.ok) {
      setCustomer(await res.json());
      setEditing(false);
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!confirm("この顧客を削除しますか？関連する荷物がある場合は削除できません。")) return;
    setDeleting(true);
    const res = await fetch(`/api/customers/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/customers");
    } else {
      alert("削除できませんでした。関連する荷物が存在する可能性があります。");
      setDeleting(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-400">読み込み中...</div>;
  }

  if (!customer) {
    return (
      <div className="text-center py-12 text-gray-400">
        顧客が見つかりません
        <div className="mt-4">
          <Link href="/customers" className="text-blue-600 hover:underline text-sm">
            顧客一覧に戻る
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/customers" className="text-gray-400 hover:text-gray-600">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">{customer.name}</h1>
            {customer.nameKana && <p className="text-sm text-gray-500">{customer.nameKana}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button
                onClick={() => setEditing(false)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
              >
                キャンセル
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                <Save size={14} />
                {saving ? "保存中..." : "保存"}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setEditing(true)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
              >
                編集
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center gap-1.5 px-3 py-2 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 text-sm disabled:opacity-50"
              >
                <Trash2 size={14} />
                削除
              </button>
            </>
          )}
        </div>
      </div>

      {/* 顧客情報 */}
      <div className="bg-white rounded-xl shadow-sm border p-5">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">基本情報</h2>
        {editing ? (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">氏名 *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">氏名（カナ）</label>
              <input
                type="text"
                value={nameKana}
                onChange={(e) => setNameKana(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">電話番号</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">郵便番号</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">住所</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">メールアドレス</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {customer.phone && (
              <div className="flex items-center gap-2 text-sm">
                <Phone size={14} className="text-gray-400" />
                <span>{customer.phone}</span>
              </div>
            )}
            {customer.address && (
              <div className="flex items-center gap-2 text-sm">
                <MapPin size={14} className="text-gray-400" />
                <span>{customer.postalCode && `〒${customer.postalCode} `}{customer.address}</span>
              </div>
            )}
            {customer.email && (
              <div className="flex items-center gap-2 text-sm">
                <Mail size={14} className="text-gray-400" />
                <a href={`mailto:${customer.email}`} className="text-blue-600 hover:underline">{customer.email}</a>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 送った荷物 */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="px-5 py-4 border-b">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <Package size={16} className="text-gray-400" />
            送った荷物 ({customer.sentPackages.length}件)
          </h2>
        </div>
        {customer.sentPackages.length === 0 ? (
          <p className="text-center py-6 text-sm text-gray-400">送った荷物はありません</p>
        ) : (
          <div className="divide-y">
            {customer.sentPackages.map((pkg) => (
              <Link
                key={pkg.id}
                href={`/packages/${pkg.id}`}
                className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50"
              >
                <span className="font-mono text-xs text-gray-500">{pkg.slipNumber}</span>
                <span className="flex-1 text-sm">→ {pkg.recipient.name}</span>
                <PackageStatusBadge status={pkg.status} />
                <span className="text-xs text-gray-400">
                  {format(new Date(pkg.createdAt), "M/d", { locale: ja })}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* 受け取った荷物 */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="px-5 py-4 border-b">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <Package size={16} className="text-gray-400" />
            受け取った荷物 ({customer.receivedPackages.length}件)
          </h2>
        </div>
        {customer.receivedPackages.length === 0 ? (
          <p className="text-center py-6 text-sm text-gray-400">受け取った荷物はありません</p>
        ) : (
          <div className="divide-y">
            {customer.receivedPackages.map((pkg) => (
              <Link
                key={pkg.id}
                href={`/packages/${pkg.id}`}
                className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50"
              >
                <span className="font-mono text-xs text-gray-500">{pkg.slipNumber}</span>
                <span className="flex-1 text-sm">← {pkg.sender.name}</span>
                <PackageStatusBadge status={pkg.status} />
                <span className="text-xs text-gray-400">
                  {format(new Date(pkg.createdAt), "M/d", { locale: ja })}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
