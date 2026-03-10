"use client";

import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import { Printer, Download } from "lucide-react";

interface QRCodeDisplayProps {
  slipNumber: string;
  senderName?: string;
  recipientName?: string;
  recipientAddress?: string;
}

export function QRCodeDisplay({
  slipNumber,
  senderName,
  recipientName,
  recipientAddress,
}: QRCodeDisplayProps) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `伝票_${slipNumber}`,
  });

  const qrUrl = `/api/qr/${slipNumber}?v=logo1`;

  return (
    <div>
      <div
        ref={printRef}
        className="border-2 border-gray-300 rounded-lg p-6 bg-white max-w-sm"
      >
        <div className="text-center mb-4">
          <p className="text-xs text-gray-500 mb-1">伝票番号</p>
          <p className="font-mono text-lg font-bold tracking-wider">{slipNumber}</p>
        </div>

        <div className="flex justify-center mb-4">
          <div className="relative w-[200px] h-[200px] border border-gray-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrUrl}
              alt={`QRコード: ${slipNumber}`}
              width={200}
              height={200}
              className="block w-[200px] h-[200px]"
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="bg-white/95 rounded-md px-1.5 py-1 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/hakobin-logo.png"
                  alt="HAKOBIN"
                  width={96}
                  height={23}
                  className="block"
                />
              </div>
            </div>
          </div>
        </div>

        {(senderName || recipientName) && (
          <div className="text-sm space-y-2 border-t pt-3">
            {senderName && (
              <div>
                <span className="text-gray-500 text-xs">送り主：</span>
                <span className="font-medium">{senderName}</span>
              </div>
            )}
            {recipientName && (
              <div>
                <span className="text-gray-500 text-xs">受取人：</span>
                <span className="font-medium">{recipientName}</span>
              </div>
            )}
            {recipientAddress && (
              <div>
                <span className="text-gray-500 text-xs">住所：</span>
                <span>{recipientAddress}</span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex gap-2 mt-4">
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
        >
          <Printer size={16} />
          印刷
        </button>
        <a
          href={qrUrl}
          download={`qr_${slipNumber}.svg`}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
        >
          <Download size={16} />
          ダウンロード
        </a>
      </div>
    </div>
  );
}
