"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdminAuth } from "@/context/AdminAuthContext";
import clsx from "clsx";

const NAV = [
  { label: "Dashboard",  href: "/dashboard",  icon: IconDashboard  },
  { label: "Products",   href: "/products",   icon: IconProducts   },
  { label: "Categories", href: "/categories", icon: IconCategories },
  { label: "Orders",     href: "/orders",     icon: IconOrders     },
  { label: "Customers",  href: "/customers",  icon: IconCustomers  },
  { label: "Audit Log",  href: "/audit",      icon: IconAudit      },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAdminAuth();

  return (
    <aside className="flex h-screen w-16 flex-col border-r border-iron bg-charcoal lg:w-56 shrink-0 sticky top-0">
      {/* Logo */}
      <div className="flex h-14 items-center gap-2.5 border-b border-iron px-3 lg:px-4">
        <span className="h-6 w-6 rounded-4 bg-gold shrink-0" />
        <span className="hidden lg:block text-sm font-semibold tracking-wide text-snow truncate">
          Puku Admin
        </span>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-0.5 p-2 flex-1">
        {NAV.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "group flex items-center gap-3 rounded-8 px-2.5 py-2 text-sm transition-colors duration-150",
                active
                  ? "border-l-2 border-gold bg-gold-dim/40 text-gold pl-[9px]"
                  : "border-l-2 border-transparent text-mist hover:bg-graphite hover:text-snow",
              )}
            >
              <Icon
                className={clsx(
                  "h-4 w-4 shrink-0 transition-colors",
                  active ? "text-gold" : "text-mist group-hover:text-snow",
                )}
              />
              <span className="hidden lg:block truncate">{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User / logout */}
      <div className="border-t border-iron p-2">
        <div className="flex items-center gap-2.5 rounded-8 px-2.5 py-2">
          <div className="h-7 w-7 rounded-full bg-gold-dim flex items-center justify-center shrink-0">
            <span className="text-xs font-bold text-gold">
              {(user?.name ?? user?.email ?? "A").slice(0, 1).toUpperCase()}
            </span>
          </div>
          <div className="hidden lg:block min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-snow">{user?.name ?? "Admin"}</p>
            <p className="truncate text-2xs text-mist">{user?.email ?? ""}</p>
          </div>
          <button
            onClick={logout}
            className="hidden lg:flex h-6 w-6 shrink-0 items-center justify-center rounded-4 text-mist hover:text-snow hover:bg-graphite transition-colors"
            title="Log out"
          >
            <IconLogout className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}

// ── Inline SVG icons ─────────────────────────────────────────────

function IconDashboard({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="6" height="6" rx="1.5" />
      <rect x="9" y="1" width="6" height="6" rx="1.5" />
      <rect x="1" y="9" width="6" height="6" rx="1.5" />
      <rect x="9" y="9" width="6" height="6" rx="1.5" />
    </svg>
  );
}

function IconProducts({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M2 4h12M2 8h12M2 12h12" strokeLinecap="round" />
    </svg>
  );
}

function IconCategories({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M1 3h5v5H1zM1 9h5v5H1zM9 3h6M9 7h6M9 11h6" strokeLinecap="round" />
    </svg>
  );
}

function IconOrders({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="1" width="12" height="14" rx="1.5" />
      <path d="M5 5h6M5 8h6M5 11h4" strokeLinecap="round" />
    </svg>
  );
}

function IconCustomers({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="5" r="3" />
      <path d="M2 14c0-3.314 2.686-6 6-6s6 2.686 6 6" strokeLinecap="round" />
    </svg>
  );
}

function IconAudit({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M2 2h12v12H2z" rx="1" />
      <path d="M5 6l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 10h6" strokeLinecap="round" />
    </svg>
  );
}

function IconLogout({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M6 2H3a1 1 0 00-1 1v10a1 1 0 001 1h3" strokeLinecap="round" />
      <path d="M11 11l3-3-3-3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 8H6" strokeLinecap="round" />
    </svg>
  );
}
