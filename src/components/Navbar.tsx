"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  CalendarDays,
  Compass,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  ShieldCheck,
  Sprout,
  Tags,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface NavigationUser {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string;
}

const PUBLIC_LINKS = [
  { href: "/", label: "Trang chủ" },
  { href: "/explore", label: "Khám phá" },
  { href: "/pricing", label: "Bảng giá" },
];

const SIDEBAR_LINKS = [
  { href: "/garden", label: "Vườn của tôi", icon: Sprout },
  { href: "/explore", label: "Khám phá", icon: Compass },
  { href: "/discussions", label: "Thảo luận", icon: MessageCircle },
  { href: "/timeline", label: "Ngày này năm xưa", icon: CalendarDays },
  { href: "/pricing", label: "Bảng giá", icon: Tags },
];

function BrandLink({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} className="flex min-w-0 items-center gap-2.5">
      <Image
        src="/logo.png"
        alt="Memory Garden"
        width={40}
        height={40}
        className="size-9 rounded-xl object-cover shrink-0 shadow-2xs"
      />
      <span className="font-display text-lg font-semibold tracking-tight text-on-surface truncate">
        Memory Garden
      </span>
    </Link>
  );
}

function SidebarContent({
  user,
  onClose,
}: {
  user: NavigationUser;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const name = user.name || user.email || "Tài khoản";

  return (
    <div className="flex min-h-full flex-col p-4">
      <div className="flex items-center justify-between gap-2 px-1 py-2">
        <BrandLink onClick={onClose} />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng menu"
            className="rounded-lg p-2 text-on-surface-variant hover:bg-surface-container"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        )}
      </div>

      <nav aria-label="Điều hướng chính" className="mt-6 flex flex-col gap-1.5">
        {SIDEBAR_LINKS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-primary-fixed/65 text-on-primary-fixed-variant"
                  : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              }`}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              {label}
            </Link>
          );
        })}

        {user.role === "ADMIN" && (
          <Link
            href="/admin"
            onClick={onClose}
            aria-current={pathname === "/admin" || pathname.startsWith("/admin/") ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
              pathname === "/admin" || pathname.startsWith("/admin/")
                ? "bg-amber-100 text-amber-900"
                : "text-amber-800 hover:bg-amber-50"
            }`}
          >
            <ShieldCheck aria-hidden="true" className="size-5 shrink-0" />
            Quản trị (Admin)
          </Link>
        )}

        <Link
          href="/memories/new"
          onClick={onClose}
          aria-current={pathname === "/memories/new" ? "page" : undefined}
          className="mt-4 flex min-h-11 items-center gap-3 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-container aria-[current=page]:bg-on-primary-fixed-variant"
        >
          <Plus aria-hidden="true" className="size-5 shrink-0" />
          Gieo hạt mới
        </Link>
      </nav>

      <div className="mt-auto pt-8">
        <div className="flex items-center gap-2.5 border-t border-outline-variant/45 px-2 pt-4">
          <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-fixed text-on-primary-fixed-variant">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.image} alt="" className="size-full object-cover" />
            ) : (
              <User aria-hidden="true" className="size-4" />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-on-surface" title={name}>
              {name}
            </p>
            {user.name && user.email && (
              <p className="truncate text-xs text-on-surface-variant" title={user.email}>
                {user.email}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="mt-2 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-on-surface-variant transition-colors hover:bg-error-container/50 hover:text-error"
        >
          <LogOut aria-hidden="true" className="size-4 shrink-0" />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}

export function GardenSidebar({ user }: { user: NavigationUser }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)");

    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) dialogRef.current?.close();
    }

    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 self-start overflow-y-auto border-r border-outline-variant/40 bg-surface-container-low md:block xl:w-60">
        <SidebarContent user={user} />
      </aside>

      <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center gap-3 border-b border-outline-variant/40 bg-surface/90 px-4 backdrop-blur-xl md:hidden">
        <button
          type="button"
          aria-label="Mở menu"
          aria-controls="garden-mobile-menu"
          aria-expanded={mobileOpen}
          aria-haspopup="dialog"
          onClick={() => {
            dialogRef.current?.showModal();
            setMobileOpen(true);
          }}
          className="rounded-lg p-2 text-on-surface hover:bg-surface-container-low"
        >
          <Menu aria-hidden="true" className="size-5" />
        </button>
        <BrandLink />
      </header>

      <dialog
        id="garden-mobile-menu"
        ref={dialogRef}
        aria-label="Menu Memory Garden"
        onClose={() => setMobileOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto overscroll-contain border-r border-outline-variant/40 bg-surface-container-low p-0 text-on-surface shadow-xl backdrop:bg-on-surface/35 md:hidden"
      >
        <SidebarContent user={user} onClose={() => dialogRef.current?.close()} />
      </dialog>
    </>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed top-0 w-full z-50 bg-surface/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(45,42,38,0.05)]">
      <div className="h-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between gap-4">
        <BrandLink />

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 whitespace-nowrap md:flex lg:gap-5">
          {PUBLIC_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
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
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold text-on-surface bg-surface-container-low hover:bg-surface-container-high transition-colors"
          >
            Đăng nhập
          </Link>
          <Link
            href="/register"
            className="hidden items-center justify-center whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold bg-primary text-on-primary hover:bg-primary-container transition-colors shadow-[0_4px_14px_rgba(45,42,38,0.08)] sm:inline-flex"
          >
            Trồng ký ức đầu tiên
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-on-surface hover:bg-surface-container-low"
            aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div id="public-mobile-menu" className="md:hidden bg-surface border-t border-outline-variant/30 px-4 py-4 flex flex-col gap-2">
          <nav aria-label="Điều hướng chính" className="flex flex-col gap-2">
            {PUBLIC_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-on-surface hover:bg-surface-container-low aria-[current=page]:bg-primary-fixed/65"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/login"
            onClick={() => setMobileOpen(false)}
            className="px-3 py-2 rounded-lg text-sm font-semibold bg-surface-container-low text-on-surface text-center"
          >
            Đăng nhập
          </Link>
          <Link href="/register" onClick={() => setMobileOpen(false)} className="rounded-lg bg-primary px-3 py-2 text-center text-sm font-semibold text-on-primary sm:hidden">
            Trồng ký ức đầu tiên
          </Link>
        </div>
      )}
    </header>
  );
}
