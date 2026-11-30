import Link from "next/link";

export function Footer() {
  return (
    <footer className="w-full bg-surface-container-low py-10 mt-16 border-t border-outline-variant/20">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="text-center md:text-left">
          <p className="font-display text-xl font-semibold text-on-surface mb-1">
            Memory Garden
          </p>
          <p className="text-sm text-on-surface-variant">
            Khu vườn ký ức dịu dàng dành riêng cho Gen Z Việt Nam.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-medium text-on-surface-variant">
          <Link href="/explore" className="hover:text-primary transition-colors">
            Khám phá vườn công khai
          </Link>
          <Link href="/timeline" className="hover:text-primary transition-colors">
            Ngày này năm xưa
          </Link>
          <Link href="/pricing" className="hover:text-primary transition-colors">
            Bảng giá
          </Link>
        </div>
      </div>
    </footer>
  );
}
