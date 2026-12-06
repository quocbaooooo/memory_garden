import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  Film,
  Flower2,
  Gift,
  Heart,
  Music2,
  Sparkles,
  Sprout,
  Sun,
} from "lucide-react";
import { auth } from "@/lib/auth";

const SAMPLE_POLAROIDS = [
  {
    src: "/sample-gardens/da-lat.webp",
    title: "Đà Lạt mùa sương",
    date: "14/10 · 🪻 Lavender",
    song: "Nàng Thơ — Hoàng Dũng",
    tilt: "-rotate-2",
    tape: "bg-amber-200/85",
  },
  {
    src: "/sample-gardens/graduation.webp",
    title: "Ngày tốt nghiệp cùng nhau",
    date: "22/06 · 🌻 Hướng dương",
    song: "Thanh Xuân — Da LAB",
    tilt: "rotate-1",
    tape: "bg-emerald-200/85",
  },
  {
    src: "/sample-gardens/da-nang.webp",
    title: "Hoàng hôn biển Đà Nẵng",
    date: "03/08 · 🌵 Xương rồng",
    song: "Lạ Lùng — Vũ.",
    tilt: "rotate-2",
    tape: "bg-rose-200/85",
  },
] as const;

export default async function HomePage() {
  const session = await auth();
  const startHref = session?.user ? "/garden" : "/register";

  return (
    <div className="flex w-full flex-col">
      {/* Hero Section */}
      <section className="relative w-full overflow-hidden">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-secondary-container/45 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-1/3 h-80 w-80 rounded-full bg-tertiary-fixed/55 blur-3xl" />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-6 py-12 lg:grid-cols-12 lg:gap-12 lg:px-12 lg:py-20">
          <div className="flex flex-col items-start gap-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-surface-container-low px-4 py-1.5 shadow-xs">
              <Sprout className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold text-on-surface-variant">
                Khu vườn ký ức dành cho Gen Z Việt
              </span>
            </div>

            <h1 className="font-display text-4xl font-semibold leading-[1.12] tracking-tight text-on-surface sm:text-5xl lg:text-[3.35rem]">
              Mỗi ký ức là một{" "}
              <span className="bg-gradient-to-r from-primary via-emerald-600 to-amber-600 bg-clip-text text-transparent">
                hạt giống nở hoa
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-on-surface-variant sm:text-lg">
              Gieo ảnh khoảnh khắc kiểu Polaroid, gắn bài hát Spotify &amp; phim
              Netflix yêu thích, tưới nước mỗi ngày và mở Blind Box hạt giống
              cùng người thương.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href={startHref}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-semibold text-on-primary shadow-md transition-all hover:-translate-y-0.5 hover:bg-primary-container"
              >
                <span>
                  {session?.user ? "Vào khu vườn của bạn" : "Bắt đầu miễn phí"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/explore"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-outline-variant/30 bg-surface-container-low px-6 py-3.5 text-sm font-semibold text-on-surface shadow-xs transition-all hover:bg-surface-container-high"
              >
                <Flower2 className="h-4 w-4 text-primary" />
                <span>Xem vườn mẫu</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-sky-900">
                <Droplets className="h-3.5 w-3.5 text-sky-600" /> Tưới vườn mỗi ngày
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-amber-900">
                <Gift className="h-3.5 w-3.5 text-amber-600" /> Blind Box hạt giống
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-emerald-900">
                <Music2 className="h-3.5 w-3.5 text-emerald-600" /> Spotify &amp; Top 10 Netflix
              </span>
            </div>
          </div>

          {/* Interactive-style Layered Garden Showcase */}
          <div className="relative lg:col-span-6">
            <div className="relative rounded-3xl border border-outline-variant/25 bg-surface-container-low p-3.5 shadow-xl sm:p-4">
              <div className="relative aspect-[16/11] overflow-hidden rounded-2xl bg-emerald-950">
                <Image
                  src="/garden-landscape.webp"
                  alt="Khung cảnh khu vườn 4 mùa Memory Garden"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />

                {/* Floating top badges */}
                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-on-surface shadow-xs backdrop-blur-xs">
                    ☀️ 4 mùa Xuân · Hạ · Thu · Đông
                  </span>
                  <span className="rounded-full bg-sky-100/95 px-3 py-1 text-[11px] font-semibold text-sky-900 shadow-xs">
                    💧 24 lượt tưới · Chuỗi 7d
                  </span>
                </div>

                {/* Floating mini polaroid */}
                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
                  <div className="rounded-2xl bg-white/95 p-2.5 shadow-lg backdrop-blur-xs">
                    <div className="flex items-center gap-2.5">
                      <Image
                        src="/sample-gardens/da-lat.webp"
                        alt="Ký ức Đà Lạt"
                        width={52}
                        height={52}
                        className="h-13 w-13 rounded-xl object-cover"
                      />
                      <div className="min-w-0 pr-1">
                        <p className="font-display text-sm font-semibold text-on-surface">
                          Khu vườn tuổi 20
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          🌻 18 ký ức · 🌠 Đã mở Hạt Sao Băng
                        </p>
                      </div>
                    </div>
                  </div>

                  <span className="hidden rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-on-primary shadow-md sm:inline-flex">
                    Đang nở hoa ✨
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl bg-surface p-3.5 shadow-xs">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
                    <Music2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-on-surface">
                      Nàng Thơ — Hoàng Dũng
                    </p>
                    <p className="truncate text-xs text-on-surface-variant">
                      Nhạc nền khu vườn · Đang phát tự động
                    </p>
                  </div>
                </div>
                <Link
                  href="/explore"
                  className="shrink-0 rounded-full bg-primary-fixed px-3 py-1 text-xs font-semibold text-on-primary-fixed hover:opacity-90"
                >
                  Ghé thăm →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Showcase Bộ dán ký ức & Vườn mẫu */}
      <section className="w-full border-y border-amber-200/50 bg-gradient-to-br from-[#fbf5e8] via-[#f8f2e6] to-[#eef4e7] py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-primary shadow-2xs">
                <Sparkles className="h-3.5 w-3.5" /> Bộ dán ký ức sáng tạo
              </span>
              <h2 className="mt-3 font-display text-3xl font-semibold text-on-surface">
                Lưu giữ theo phong cách riêng của bạn
              </h2>
            </div>
            <p className="max-w-md text-sm text-on-surface-variant">
              Trình bày ảnh thành Polaroid, Cuộn phim 35mm chạy ngang, Tem thư
              hay Bảng ghim — mỗi ký ức đều như một trang nhật ký nghệ thuật.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
            {SAMPLE_POLAROIDS.map((card) => (
              <div
                key={card.title}
                className={`relative rounded-2xl bg-white p-3 pb-5 shadow-[0_12px_28px_rgba(45,42,38,0.10)] ring-1 ring-black/5 transition duration-200 hover:-translate-y-1 hover:rotate-0 hover:shadow-xl ${card.tilt}`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute -top-2 left-1/2 h-4 w-16 -translate-x-1/2 -rotate-2 rounded-xs ${card.tape} shadow-2xs`}
                />
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-container">
                  <Image
                    src={card.src}
                    alt={card.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="mt-3 px-1">
                  <p className="text-xs font-medium text-primary">{card.date}</p>
                  <h3 className="mt-0.5 font-display text-lg font-semibold text-on-surface">
                    {card.title}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <Music2 className="h-3.5 w-3.5 text-secondary" />
                    <span>{card.song}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 01 / Hành trình */}
      <section className="w-full bg-surface-container-low py-16 lg:py-22">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">
                01 / Hành trình
              </p>
              <h2 className="font-display text-3xl font-medium text-on-surface">
                Vườn của bạn lớn lên như thế nào
              </h2>
            </div>
            <p className="max-w-md text-on-surface-variant">
              Chỉ với ba bước nhẹ nhàng mỗi ngày, những mảnh ghép rời rạc sẽ hóa
              thành một khu vườn sống động.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
            <div className="flex flex-col gap-5 rounded-2xl bg-surface p-8 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-fixed text-on-primary-fixed">
                  <Sprout className="h-6 w-6" />
                </div>
                <span className="text-xs font-medium text-on-surface-variant">
                  Bước 01
                </span>
              </div>
              <div>
                <h3 className="mb-2 font-display text-xl font-medium text-on-surface">
                  Gieo hạt
                </h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  Tải ảnh và video khoảnh khắc lên khu vườn, tùy chọn kiểu dán
                  Polaroid, Cuộn phim hay Tem thư theo ý thích.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-5 rounded-2xl bg-surface p-8 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-tertiary-fixed text-on-tertiary-fixed">
                  <Music2 className="h-6 w-6" />
                </div>
                <span className="text-xs font-medium text-on-surface-variant">
                  Bước 02
                </span>
              </div>
              <div>
                <h3 className="mb-2 font-display text-xl font-medium text-on-surface">
                  Gắn nhạc &amp; phim
                </h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  Đính kèm bài hát Spotify, phim Nguồn C hoặc lưu thẳng từ Top
                  10 Netflix đang thảo luận vào vườn kỷ niệm.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-5 rounded-2xl bg-surface p-8 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container">
                  <Droplets className="h-6 w-6" />
                </div>
                <span className="text-xs font-medium text-on-surface-variant">
                  Bước 03
                </span>
              </div>
              <div>
                <h3 className="mb-2 font-display text-xl font-medium text-on-surface">
                  Tưới nước &amp; mở Blind Box
                </h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  Hoàn thành nhiệm vụ mỗi ngày để tích lũy điểm nước, giữ chuỗi
                  chăm vườn và sưu tầm đủ bộ mở khóa Hạt Sao Băng.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 / Tính năng nổi bật */}
      <section className="w-full py-16 lg:py-22">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="mb-12">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">
              02 / Tính năng nổi bật
            </p>
            <h2 className="font-display text-3xl font-medium text-on-surface">
              Chạm nhẹ vào từng lớp ký ức
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col justify-between gap-6 rounded-2xl bg-secondary-container/50 p-7 shadow-sm">
              <div>
                <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-medium text-on-secondary-container">
                  <Sun className="h-3.5 w-3.5" />
                  Nhắc nhớ dịu dàng
                </span>
                <h3 className="mb-2.5 font-display text-xl font-medium text-on-surface">
                  Ngày này năm xưa
                </h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  Quay lại xem những khoảnh khắc trùng ngày tháng từ các năm
                  trước kèm giai điệu năm nào.
                </p>
              </div>
              <Link
                href="/timeline"
                className="inline-flex items-center gap-1 text-sm font-semibold text-on-secondary-container hover:underline"
              >
                Mở dòng thời gian <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="flex flex-col justify-between gap-6 rounded-2xl bg-sky-50 p-7 shadow-sm">
              <div>
                <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-sky-900">
                  <Gift className="h-3.5 w-3.5 text-sky-600" />
                  Chăm vườn mỗi ngày
                </span>
                <h3 className="mb-2.5 font-display text-xl font-medium text-on-surface">
                  Tưới nước &amp; Blind Box
                </h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  Mở 1 hạt giống ngẫu nhiên mỗi ngày, tích lũy điểm nước và giữ
                  chuỗi ngày chăm sóc vườn.
                </p>
              </div>
              <Link
                href="/garden"
                className="inline-flex items-center gap-1 text-sm font-semibold text-sky-900 hover:underline"
              >
                Chăm vườn ngay <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="flex flex-col justify-between gap-6 rounded-2xl bg-tertiary-fixed/60 p-7 shadow-sm">
              <div>
                <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-medium text-on-tertiary-fixed-variant">
                  <Film className="h-3.5 w-3.5" />
                  Cộng đồng phim &amp; nhạc
                </span>
                <h3 className="mb-2.5 font-display text-xl font-medium text-on-surface">
                  Thảo luận Top 10 Netflix
                </h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  Bàn luận phim Netflix &amp; nhạc thịnh hành cùng bạn bè và lưu
                  thẳng cảm nhận về vườn.
                </p>
              </div>
              <Link
                href="/discussions"
                className="inline-flex items-center gap-1 text-sm font-semibold text-on-tertiary-fixed-variant hover:underline"
              >
                Vào phòng thảo luận <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="flex flex-col justify-between gap-6 rounded-2xl bg-primary-fixed/40 p-7 shadow-sm">
              <div>
                <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-medium text-on-primary-fixed-variant">
                  <Heart className="h-3.5 w-3.5" />
                  Kết nối riêng tư
                </span>
                <h3 className="mb-2.5 font-display text-xl font-medium text-on-surface">
                  Vườn chung bạn thân
                </h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  Cùng người yêu hoặc hội bạn thân gieo trồng một khu vườn bí
                  mật chỉ riêng nhóm bạn.
                </p>
              </div>
              <Link
                href="/garden"
                className="inline-flex items-center gap-1 text-sm font-semibold text-on-primary-fixed-variant hover:underline"
              >
                Vào khu vườn riêng <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 03 / Bảng giá tóm tắt */}
      <section className="w-full bg-surface-container-low py-16 lg:py-22">
        <div className="mx-auto max-w-5xl px-6 lg:px-12">
          <div className="mx-auto mb-12 max-w-xl text-center">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">
              03 / Bảng giá
            </p>
            <h2 className="mb-3 font-display text-3xl font-medium text-on-surface">
              Chọn khu vườn phù hợp với bạn
            </h2>
            <p className="text-on-surface-variant">
              Bắt đầu gieo hạt miễn phí, nâng cấp bất cứ lúc nào khi khu vườn
              của bạn lớn dần.
            </p>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-8 md:grid-cols-2">
            <div className="flex flex-col justify-between gap-8 rounded-2xl bg-surface p-8 shadow-sm">
              <div>
                <span className="mb-4 inline-block rounded-full bg-surface-container-high px-3 py-1 text-xs font-medium text-on-surface-variant">
                  Miễn phí
                </span>
                <h3 className="mb-2 font-display text-2xl font-medium text-on-surface">
                  Gói Hạt Mầm
                </h3>
                <p className="mb-6 font-display text-4xl font-semibold text-on-surface">
                  0đ<span className="font-sans text-sm text-on-surface-variant">/tháng</span>
                </p>
                <ul className="flex flex-col gap-3 text-sm text-on-surface-variant">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                    <span>Tối đa 100 ký ức &amp; 1 GB ảnh</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                    <span>3 luống cây &amp; 1 vườn chung với bạn bè</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                    <span>Gắn nhạc Spotify &amp; phim Nguồn C</span>
                  </li>
                </ul>
              </div>
              <Link
                href={startHref}
                className="inline-flex w-full items-center justify-center rounded-xl bg-surface-container-high px-6 py-3.5 text-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-highest"
              >
                Bắt đầu miễn phí
              </Link>
            </div>

            <div className="flex flex-col justify-between gap-8 rounded-2xl bg-primary p-8 text-on-primary shadow-xl">
              <div>
                <span className="mb-4 inline-block rounded-full bg-primary-fixed px-3 py-1 text-xs font-semibold text-on-primary-fixed">
                  Phổ biến nhất
                </span>
                <h3 className="mb-2 font-display text-2xl font-medium">
                  Gói Khu Vườn Nở Hoa
                </h3>
                <p className="mb-6 font-display text-4xl font-semibold">
                  49.000đ
                  <span className="font-sans text-sm opacity-80">/tháng</span>
                </p>
                <ul className="flex flex-col gap-3 text-sm text-on-primary/90">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-fixed" />
                    <span>Không giới hạn ký ức, cây &amp; ảnh chất lượng gốc</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-fixed" />
                    <span>Nhiều vườn chung với người thương &amp; bạn thân</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-fixed" />
                    <span>Nhắc nhớ “Ngày này năm xưa” mỗi sáng</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/pricing"
                className="inline-flex w-full items-center justify-center rounded-xl bg-surface px-6 py-3.5 text-sm font-semibold text-primary shadow-md transition-colors hover:bg-primary-fixed hover:text-on-primary-fixed"
              >
                Xem chi tiết bảng giá
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
