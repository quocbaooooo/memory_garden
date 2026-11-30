"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Flower2, LogOut, Menu, Plus, User, X } from "lucide-react";
import { useState } from "react";

interface NavbarProps {
  user: {
    id?: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
  } | null;
}

const NAV_LINKS = [
  { href: "/garden", label: "Vườn của tôi" },
  { href: "/explore", label: "Khám phá" },
  { href: "/timeline", label: "Ngày này năm xưa" },
  { href: "/pricing", label: "Bảng giá" },
];

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed top-0 w-full z-50 bg-surface/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(45,42,38,0.05)]">
      <div className="h-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="w-9 h-9 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
            <Flower2 className="w-5 h-5" />
          </span>
          <span className="font-display text-xl font-semibold text-on-surface tracking-tight">
            Memory Garden
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                  active
                    ? "bg-primary-container text-on-primary-container"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                href="/memories/new"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-primary text-on-primary hover:bg-primary-container transition-colors shadow-[0_4px_14px_rgba(45,42,38,0.08)]"
              >
                <Plus className="w-4 h-4" />
                Gieo hạt mới
              </Link>
              <div className="hidden sm:flex items-center gap-2 pl-2">
                <div className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center text-xs font-bold overflow-hidden">
                  {user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.image}
                      alt={user.name ?? "Avatar"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                </div>
                <span className="text-sm font-medium text-on-surface max-w-[110px] truncate">
                  {user.name ?? user.email}
                </span>
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  title="Đăng xuất"
                  className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold text-on-surface bg-surface-container-low hover:bg-surface-container-high transition-colors"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold bg-primary text-on-primary hover:bg-primary-container transition-colors shadow-[0_4px_14px_rgba(45,42,38,0.08)]"
              >
                Trồng ký ức đầu tiên
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-on-surface hover:bg-surface-container-low"
            aria-label="Mở menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-surface border-t border-outline-variant/30 px-4 py-4 flex flex-col gap-2">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg text-sm font-semibold text-on-surface hover:bg-surface-container-low"
            >
              {link.label}
            </Link>
          ))}
          {user ? (
            <>
              <Link
                href="/memories/new"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-semibold bg-primary text-on-primary text-center"
              >
                + Gieo hạt ký ức mới
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-error text-left hover:bg-error-container/40"
              >
                Đăng xuất ({user.name ?? user.email})
              </button>
            </>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg text-sm font-semibold bg-surface-container-low text-on-surface text-center"
            >
              Đăng nhập
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
