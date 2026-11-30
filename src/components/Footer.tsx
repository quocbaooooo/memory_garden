import Link from "next/link";
import { ArrowUp, Flower2, Sprout } from "lucide-react";

export function Footer({ signedIn }: { signedIn: boolean }) {
  const groups = signedIn ? [
    { title: "Khu vườn", links: [
      { href: "/garden", label: "Vườn của tôi" },
      { href: "/timeline", label: "Ngày này năm xưa" },
    ] },
    { title: "Cộng đồng", links: [
      { href: "/explore", label: "Khám phá vườn công khai" },
      { href: "/discussions", label: "Thảo luận phim & nhạc" },
    ] },
    { title: "Tài khoản", links: [
      { href: "/pricing", label: "Bảng giá" },
    ] },
  ] : [
    { title: "Memory Garden", links: [
      { href: "/", label: "Trang chủ" },
      { href: "/explore", label: "Khám phá" },
      { href: "/pricing", label: "Bảng giá" },
    ] },
    { title: "Tài khoản", links: [
      { href: "/login", label: "Đăng nhập" },
      { href: "/register", label: "Tạo tài khoản" },
    ] },
  ];

  return (
    <footer className="mt-12 w-full border-t border-outline-variant/35 bg-gradient-to-br from-surface-container-low via-surface-container-low to-primary-fixed/20">
      <div className="mx-auto max-w-7xl px-5 pt-8 sm:px-8 lg:px-10">
        <div className="grid gap-7 pb-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] xl:gap-10">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 font-display text-xl font-semibold">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary-fixed text-primary">
                <Flower2 aria-hidden="true" className="size-5" />
              </span>
              Memory Garden
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-on-surface-variant">Lưu lại ảnh, bài hát và câu chuyện của những ngày bạn muốn nhớ.</p>
            <Link href={signedIn ? "/memories/new" : "/register"} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 text-xs font-semibold text-on-primary transition-colors hover:bg-primary-container">
              <Sprout aria-hidden="true" className="size-4" />
              {signedIn ? "Gieo ký ức mới" : "Bắt đầu khu vườn của bạn"}
            </Link>
          </div>
          <nav aria-label="Liên kết cuối trang" className={`grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6 ${signedIn ? "sm:grid-cols-3" : ""}`}>
            {groups.map(({ title, links }) => (
              <div key={title}>
                <h2 className="text-sm font-semibold text-primary">{title}</h2>
                <ul className="mt-2 space-y-2">
                  {links.map(({ href, label }) => (
                    <li key={href}><Link href={href} className="text-sm text-on-surface-variant hover:text-primary hover:underline">{label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-outline-variant/40 py-4 text-xs text-on-surface-variant">
          <small className="text-xs">© {new Date().getFullYear()} Memory Garden</small>
          <a href="#dau-trang" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
            Về đầu trang <ArrowUp aria-hidden="true" className="size-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
