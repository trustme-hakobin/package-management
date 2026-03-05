"use client";

import { useState, useEffect, useRef } from "react";
import { Search, User, Plus } from "lucide-react";

interface Customer {
  id: string;
  name: string;
  nameKana: string | null;
  phone: string | null;
  address: string | null;
}

interface CustomerSelectProps {
  label: string;
  value: string;
  onChange: (customerId: string) => void;
}

export function CustomerSelect({ label, value, onChange }: CustomerSelectProps) {
  const [query, setQuery] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value) {
      fetch(`/api/customers/${value}`)
        .then((r) => r.json())
        .then((c) => setSelected(c))
        .catch(() => {});
    }
  }, [value]);

  useEffect(() => {
    if (!isOpen) return;
    setIsLoading(true);
    const timer = setTimeout(() => {
      fetch(`/api/customers?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((data) => setCustomers(data))
        .finally(() => setIsLoading(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [query, isOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (customer: Customer) => {
    setSelected(customer);
    onChange(customer.id);
    setIsOpen(false);
    setQuery("");
  };

  return (
    <div ref={ref} className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>

      {selected ? (
        <div className="flex items-center justify-between p-3 border border-gray-300 rounded-lg bg-gray-50">
          <div className="flex items-center gap-2">
            <User size={16} className="text-gray-500" />
            <div>
              <p className="font-medium text-sm">{selected.name}</p>
              {selected.phone && <p className="text-xs text-gray-500">{selected.phone}</p>}
              {selected.address && <p className="text-xs text-gray-500">{selected.address}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              onChange("");
            }}
            className="text-gray-400 hover:text-gray-600 text-xs"
          >
            変更
          </button>
        </div>
      ) : (
        <div>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setIsOpen(true)}
              placeholder="名前・電話番号で検索..."
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          {isOpen && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
              {isLoading ? (
                <div className="p-3 text-center text-sm text-gray-500">検索中...</div>
              ) : customers.length === 0 ? (
                <div className="p-3 text-center text-sm text-gray-500">
                  顧客が見つかりません
                </div>
              ) : (
                customers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelect(c)}
                    className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b last:border-0"
                  >
                    <div className="font-medium text-sm">{c.name}</div>
                    {c.nameKana && <div className="text-xs text-gray-500">{c.nameKana}</div>}
                    <div className="flex gap-3 mt-0.5">
                      {c.phone && <span className="text-xs text-gray-500">{c.phone}</span>}
                      {c.address && <span className="text-xs text-gray-500 truncate">{c.address}</span>}
                    </div>
                  </button>
                ))
              )}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  window.open("/customers?new=1", "_blank");
                }}
                className="w-full text-left px-4 py-3 hover:bg-blue-50 text-blue-600 text-sm flex items-center gap-2 border-t"
              >
                <Plus size={14} />
                新規顧客を登録
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
