"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { ScanLine, Camera, CameraOff, MapPin, CheckCircle, AlertCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import jsQR from "jsqr";

const SCAN_TYPES = [
  { value: "PICKUP", label: "持出（集荷）" },
  { value: "TRANSIT", label: "通過" },
  { value: "OUT_FOR_DELIVERY", label: "配達開始" },
  { value: "DELIVERED", label: "配達完了" },
  { value: "RETURNED", label: "持戻り" },
];

interface ScanResult {
  success: boolean;
  message: string;
  slipNumber?: string;
  newStatus?: string;
  error?: string;
  code?: string;
  heldBy?: string;
}

function ScanContent() {
  const searchParams = useSearchParams();
  const [slipNumber, setSlipNumber] = useState(searchParams.get("slip") || "");
  const [scanType, setScanType] = useState("PICKUP");
  const [locationName, setLocationName] = useState("");
  const [scannedBy, setScannedBy] = useState("");
  const [notes, setNotes] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const getLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setIsGettingLocation(false);
      },
      () => setIsGettingLocation(false),
      { timeout: 10000 }
    );
  }, []);

  const stopCamera = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const scanFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
      animFrameRef.current = requestAnimationFrame(scanFrame);
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height);

    if (code && code.data) {
      setSlipNumber(code.data);
      stopCamera();
      return;
    }

    animFrameRef.current = requestAnimationFrame(scanFrame);
  }, [stopCamera]);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
      animFrameRef.current = requestAnimationFrame(scanFrame);
    } catch {
      alert("カメラへのアクセスを許可してください");
    }
  }, [scanFrame]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const postScan = useCallback(async (forceTakeover = false) => {
    if (!slipNumber.trim()) {
      setResult({ success: false, message: "伝票番号を入力してください" });
      return { ok: false as const, data: null };
    }

    setIsSubmitting(true);
    setResult(null);

    const res = await fetch("/api/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        qrData: slipNumber.trim(),
        slipNumber: slipNumber.trim(),
        scanType,
        locationName: locationName || null,
        latitude: lat,
        longitude: lng,
        scannedBy: scannedBy || null,
        notes: notes || null,
        forceTakeover,
      }),
    });

    const data = await res.json();
    if (res.ok) {
      setResult({ success: true, message: data.message, slipNumber: data.slipNumber, newStatus: data.newStatus });
      setSlipNumber("");
      setNotes("");
      setIsSubmitting(false);
      return { ok: true as const, data };
    }

    setResult({ success: false, message: data.error || "エラーが発生しました", code: data.code, heldBy: data.heldBy });
    setIsSubmitting(false);
    return { ok: false as const, data };
  }, [slipNumber, scanType, locationName, lat, lng, scannedBy, notes]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const first = await postScan(false);
    if (!first.ok && first.data?.code === "NEED_TAKEOVER_CONFIRMATION") {
      const ok = window.confirm(`${first.data.error}\n\nOK: 引き継ぐ / キャンセル: 中止`);
      if (ok) {
        await postScan(true);
      }
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <ScanLine size={24} className="text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-900">スキャン</h1>
      </div>

      {result && (
        <div className={`flex items-start gap-3 p-4 rounded-lg border ${
          result.success
            ? "bg-green-50 border-green-200 text-green-800"
            : "bg-red-50 border-red-200 text-red-800"
        }`}>
          {result.success ? <CheckCircle size={20} className="shrink-0 mt-0.5" /> : <AlertCircle size={20} className="shrink-0 mt-0.5" />}
          <div>
            <p className="font-medium text-sm">{result.message}</p>
            {result.slipNumber && (
              <a href={`/packages?q=${result.slipNumber}`} className="text-xs underline mt-0.5 block">
                荷物を確認する
              </a>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border p-5 space-y-4">
        {/* カメラ */}
        {cameraActive ? (
          <div className="space-y-2">
            <video ref={videoRef} className="w-full rounded-lg bg-black" playsInline muted />
            <canvas ref={canvasRef} className="hidden" />
            <button
              type="button"
              onClick={stopCamera}
              className="flex items-center gap-2 text-sm text-red-600 hover:underline"
            >
              <CameraOff size={14} />
              カメラを停止
            </button>
          </div>
        ) : (
          <canvas ref={canvasRef} className="hidden" />
        )}

        {/* 伝票番号 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            伝票番号 *
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={slipNumber}
              onChange={(e) => setSlipNumber(e.target.value)}
              placeholder="伝票番号を入力 (16桁)"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono"
            />
            <button
              type="button"
              onClick={cameraActive ? stopCamera : startCamera}
              className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
            >
              <Camera size={16} />
              QR読取
            </button>
          </div>
        </div>

        {/* スキャン種別 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            スキャン種別 *
          </label>
          <div className="grid grid-cols-3 gap-2">
            {SCAN_TYPES.map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => setScanType(type.value)}
                className={`py-2 px-3 rounded-lg border text-sm font-medium transition-colors ${
                  scanType === type.value
                    ? "bg-blue-600 border-blue-600 text-white"
                    : "border-gray-300 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>

        {/* 場所 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            場所・拠点名
          </label>
          <input
            type="text"
            value={locationName}
            onChange={(e) => setLocationName(e.target.value)}
            placeholder="例: 東京営業所、顧客住所"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>

        {/* 位置情報 */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={getLocation}
            disabled={isGettingLocation}
            className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm disabled:opacity-50"
          >
            <MapPin size={14} />
            {isGettingLocation ? "取得中..." : "GPS取得"}
          </button>
          {lat && lng && (
            <span className="text-xs text-green-600">
              {lat.toFixed(4)}, {lng.toFixed(4)}
            </span>
          )}
        </div>

        {/* 担当者 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            担当者名
          </label>
          <input
            type="text"
            value={scannedBy}
            onChange={(e) => setScannedBy(e.target.value)}
            placeholder="例: 山田 太郎"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>

        {/* メモ */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            メモ
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="任意のメモ..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <ScanLine size={16} />
          {isSubmitting ? "記録中..." : "スキャン記録"}
        </button>
      </form>
    </div>
  );
}

export default function ScanPage() {
  return (
    <Suspense fallback={<div className="text-center py-12 text-gray-400">読み込み中...</div>}>
      <ScanContent />
    </Suspense>
  );
}
