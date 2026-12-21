"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  ClipboardList,
  FileText,
  Gauge,
  Image as ImageIcon,
  LayoutGrid,
  ListChecks,
  LogOut,
  Mail,
  Menu,
  Percent,
  ScrollText,
  Settings,
  SlidersHorizontal,
  Soup,
  Truck,
  Users,
  X,
} from "lucide-react";
import type { AppRole } from "@/types/domain";

const ITEMS: { href: string; label: string; icon: typeof Gauge; min: AppRole }[] = [
  { href: "/admin", label: "Dashboard", icon: Gauge, min: "staff" },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList, min: "staff" },
  { href: "/admin/products", label: "Products", icon: Soup, min: "admin" },
  { href: "/admin/categories", label: "Categories", icon: LayoutGrid, min: "admin" },
  { href: "/admin/customisations", label: "Customisations", icon: SlidersHorizontal, min: "admin" },
  { href: "/admin/combos", label: "Meal combos", icon: ListChecks, min: "admin" },
  { href: "/admin/offers", label: "Offers & coupons", icon: Percent, min: "admin" },
  { href: "/admin/customers", label: "Customers", icon: Users, min: "admin" },
  { href: "/admin/content", label: "Website content", icon: FileText, min: "admin" },
  { href: "/admin/media", label: "Media library", icon: ImageIcon, min: "admin" },
  { href: "/admin/delivery", label: "Delivery & hours", icon: Truck, min: "admin" },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3, min: "admin" },
  { href: "/admin/emails", label: "Emails", icon: Mail, min: "admin" },
  { href: "/admin/settings", label: "Settings", icon: Settings, min: "admin" },
  { href: "/admin/audit-logs", label: "Audit log", icon: ScrollText, min: "admin" },
];
const RANK: Record<AppRole, number> = { staff: 1, admin: 2, owner: 3 };

export function AdminNav({ role, email, signOut }: { role: AppRole; email: string; signOut: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = ITEMS.filter((i) => RANK[role] >= RANK[i.min]);
  return (
    <>
      <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 lg:hidden">
        <span className="font-display text-lg font-extrabold text-chilli">Tadka Tales admin</span>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="admin-nav" className="rounded p-2 hover:bg-neutral-100" aria-label="Toggle navigation">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      <aside
        id="admin-nav"
        className={`${open ? "block" : "hidden"} border-r border-neutral-200 bg-white lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto`}
      >
        <div className="hidden px-5 pb-2 pt-5 lg:block">
          <Link href="/admin" className="font-display text-xl font-extrabold text-chilli [font-variation-settings:'wdth'_80]">
            Tadka Tales
          </Link>
          <p className="text-xs text-neutral-500">Kitchen admin</p>
        </div>
        <nav aria-label="Admin" className="px-2 py-2">
          <ul className="space-y-0.5">
            {items.map(({ href, label, icon: Icon }) => {
              const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium ${active ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-100"}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="border-t border-neutral-200 px-4 py-4 text-xs text-neutral-600">
          <p className="truncate font-medium text-neutral-800">{email}</p>
          <p className="capitalize">{role}</p>
          <div className="mt-3 flex items-center gap-3">
            <Link href="/" className="underline">
              View site
            </Link>
            <form action={signOut}>
              <button className="inline-flex items-center gap-1 underline">
                <LogOut className="h-3.5 w-3.5" aria-hidden /> Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
