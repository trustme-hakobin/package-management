"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, Users, ScanLine, LayoutDashboard } from "lucide-react";

const links = [
  { href: "/", label: "ダッシュボード", icon: LayoutDashboard },
  { href: "/packages", label: "荷物管理", icon: Package },
  { href: "/scan", label: "スキャン", icon: ScanLine },
  { href: "/customers", label: "顧客管理", icon: Users },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="bg-blue-700 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center h-14">
          <div className="flex items-center gap-2 mr-8">
            <Package size={22} />
            <span className="font-bold text-lg">荷物管理システム</span>
          </div>
          <div className="flex items-center gap-1">
            {links.map(({ href, label, icon: Icon }) => {
              const isActive = pathname === href || (href !== "/" && pathname.startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm transition-colors ${
                    isActive
                      ? "bg-blue-900 text-white"
                      : "text-blue-100 hover:bg-blue-600"
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
