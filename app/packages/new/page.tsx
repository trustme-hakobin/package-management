"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CustomerSelect } from "@/components/CustomerSelect";
import { ArrowLeft, Package } from "lucide-react";
import Link from "next/link";

const SIZE_OPTIONS = [
  { value: "", label: "選択してください" },
  { value: "SIZE_60", label: "60サイズ（重量2kg以内）" },
  { value: "SIZE_80", label: "80サイズ（重量5kg以内）" },
  { value: "SIZE_100", label: "100サイズ（重量10kg以内）" },
  { value: "SIZE_120", label: "120サイズ（重量15kg以内）" },
  { value: "SIZE_140", label: "140サイズ（重量20kg以内）" },
  { value: "SIZE_160", label: "160サイズ（重量25kg以内）" },
];

export default function NewPackagePage() {
  const router = useRouter();
  const [senderId, setSenderId] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [sizeClass, setSizeClass] = useState("");
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderId || !recipientId) {
      setError("送り主と受取人を選択してください");
      return;
    }

    setIsSubmitting(true);
    setError("");

    const res = await fetch("/api/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        senderId,
        recipientId,
        weightKg: weightKg || null,
        sizeClass: sizeClass || null,
        estimatedDeliveryDate: estimatedDeliveryDate || null,
        notes: notes || null,
      }),
    });

    if (res.ok) {
      const pkg = await res.json();
      router.push(`/packages/${pkg.id}`);
    } else {
      const data = await res.json();
      setError(data.error || "登録に失敗しました");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/packages" className="text-gray-400 hover:text-gray-600">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">新規荷物登録</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border p-6 space-y-5">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <CustomerSelect label="送り主 *" value={senderId} onChange={setSenderId} />
        <CustomerSelect label="受取人 *" value={recipientId} onChange={setRecipientId} />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              重量 (kg)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="例: 2.5"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              サイズ区分
            </label>
            <select
              value={sizeClass}
              onChange={(e) => setSizeClass(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              {SIZE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            配達希望日
          </label>
          <input
            type="date"
            value={estimatedDeliveryDate}
            onChange={(e) => setEstimatedDeliveryDate(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            備考
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="壊れ物注意、冷蔵など..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link
            href="/packages"
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
          >
            キャンセル
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50"
          >
            <Package size={16} />
            {isSubmitting ? "登録中..." : "登録する"}
          </button>
        </div>
      </form>
    </div>
  );
}
