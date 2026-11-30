import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Flower2,
  Headphones,
  Heart,
  Music2,
  Sprout,
  Sun,
} from "lucide-react";
import { auth } from "@/lib/auth";

export default async function HomePage() {
  const session = await auth();
  const startHref = session?.user ? "/garden" : "/register";

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section className="relative w-full overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-secondary-container/40 blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 -right-24 w-80 h-80 rounded-full bg-tertiary-fixed/50 blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
          <div className="lg:col-span-6 flex flex-col items-start gap-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-container-low shadow-sm">
              <Sprout className="w-4 h-4 text-primary" />
              <span className="text-xs font-medium text-on-surface-variant">
                Khu vườn ký ức dành cho Gen Z Việt
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-on-surface leading-[1.15] tracking-tight">
              Mỗi ký ức là một hạt giống
            </h1>

            <p className="text-lg text-on-surface-variant max-w-xl leading-relaxed">
              Lưu giữ ảnh, nhạc và phim gắn với khoảnh khắc của bạn — để năm
              sau quay lại, vườn vẫn nở hoa.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href={startHref}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-on-primary text-sm font-semibold shadow-md hover:bg-primary-container transition-all"
              >
                <span>
                  {session?.user ? "Vào khu vườn của bạn" : "Bắt đầu miễn phí"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/explore"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold shadow-sm hover:bg-surface-container-high transition-all"
              >
                <Flower2 className="w-4 h-4 text-primary" />
                <span>Xem vườn mẫu</span>
              </Link>
            </div>

            <p className="text-sm text-on-surface-variant pt-2">
              Hơn <span className="font-semibold text-on-surface">12.000+</span>{" "}
              hạt giống ký ức đã được gieo tuần này
            </p>
          </div>

          <div className="lg:col-span-6 relative">
            <div className="relative rounded-2xl overflow-hidden shadow-xl bg-surface-container-low p-4">
              <div className="rounded-xl bg-gradient-to-br from-primary-fixed/50 via-surface-container-low to-secondary-container/50 aspect-[4/3] flex flex-col items-center justify-center p-8 text-center">
                <span className="text-6xl mb-4">🌻</span>
                <h2 className="font-display text-2xl font-semibold text-on-surface mb-2">
                  Khu vườn tuổi 20
                </h2>
                <p className="text-sm text-on-surface-variant max-w-sm">
                  Tất cả những buổi chiều nắng, bài hát nghe đi nghe lại và bộ
                  phim xem cùng nhau đều nằm gọn ở đây.
                </p>
              </div>

              <div className="mt-4 bg-surface/95 backdrop-blur-md rounded-xl p-4 shadow-sm flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center shrink-0 text-on-secondary-container">
                    <Music2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">
                      Nàng Thơ — Hoàng Dũng
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      Đang phát trong ký ức 14/10
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed text-xs font-semibold shrink-0">
                  Đang nở hoa
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 01 / Hành trình */}
      <section className="w-full py-16 lg:py-24 bg-surface-container-low">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">
                01 / Hành trình
              </p>
              <h2 className="font-display text-3xl font-medium text-on-surface">
                Vườn của bạn lớn lên như thế nào
              </h2>
            </div>
            <p className="text-on-surface-variant max-w-md">
              Chỉ với ba bước nhẹ nhàng mỗi ngày, những mảnh ghép rời rạc sẽ hóa
              thành một khu vườn sống động.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            <div className="bg-surface rounded-2xl p-8 shadow-sm flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
                  <Sprout className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium text-on-surface-variant">
                  Bước 01
                </span>
              </div>
              <div>
                <h3 className="font-display text-xl font-medium text-on-surface mb-2">
                  Gieo hạt
                </h3>
                <p className="text-on-surface-variant text-sm leading-relaxed">
                  Tải ảnh và video khoảnh khắc của bạn lên khu vườn. Mỗi bức ảnh
                  là một hạt giống nhỏ được cất giữ an toàn.
                </p>
              </div>
            </div>

            <div className="bg-surface rounded-2xl p-8 shadow-sm flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-tertiary-fixed flex items-center justify-center text-on-tertiary-fixed">
                  <Music2 className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium text-on-surface-variant">
                  Bước 02
                </span>
              </div>
              <div>
                <h3 className="font-display text-xl font-medium text-on-surface mb-2">
                  Gắn nhạc & phim
                </h3>
                <p className="text-on-surface-variant text-sm leading-relaxed">
                  Đính kèm bài hát Spotify hoặc bộ phim Nguồn C gắn liền với ngày
                  hôm ấy để âm thanh và cảm xúc luôn vẹn nguyên.
                </p>
              </div>
            </div>

            <div className="bg-surface rounded-2xl p-8 shadow-sm flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-secondary-container flex items-center justify-center text-on-secondary-container">
                  <Flower2 className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium text-on-surface-variant">
                  Bước 03
                </span>
              </div>
              <div>
                <h3 className="font-display text-xl font-medium text-on-surface mb-2">
                  Chăm vườn & nhìn lại
                </h3>
                <p className="text-on-surface-variant text-sm leading-relaxed">
                  Ngắm nhìn từng luống cây ký ức lớn lên và nở hoa theo thời
                  gian, dịu dàng nhắc bạn về những ngày đã qua.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 / Tính năng nổi bật */}
      <section className="w-full py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="mb-12">
            <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">
              02 / Tính năng nổi bật
            </p>
            <h2 className="font-display text-3xl font-medium text-on-surface">
              Chạm nhẹ vào từng lớp ký ức
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            <div className="bg-secondary-container/50 rounded-2xl p-8 shadow-sm flex flex-col justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface text-on-secondary-container text-xs font-medium mb-4">
                  <Sun className="w-3.5 h-3.5" />
                  Nhắc nhớ dịu dàng
                </span>
                <h3 className="font-display text-xl font-medium text-on-surface mb-3">
                  Ngày này năm xưa
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Quay lại xem những khoảnh khắc trùng ngày tháng từ các năm
                  trước, kèm giai điệu năm nào như ánh nắng sớm ghé qua khung
                  cửa.
                </p>
              </div>
              <Link
                href="/timeline"
                className="text-sm font-semibold text-on-secondary-container hover:underline inline-flex items-center gap-1"
              >
                Mở dòng thời gian <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="bg-tertiary-fixed/60 rounded-2xl p-8 shadow-sm flex flex-col justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface text-on-tertiary-fixed-variant text-xs font-medium mb-4">
                  <Headphones className="w-3.5 h-3.5" />
                  Âm thanh hoài niệm
                </span>
                <h3 className="font-display text-xl font-medium text-on-surface mb-3">
                  Gắn bài hát cho từng khoảnh khắc
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Một bài hát có thể đưa bạn trở về đúng buổi chiều mưa năm ấy.
                  Tìm và phát trực tiếp qua Spotify Embed ngay trên thẻ ký ức.
                </p>
              </div>
              <Link
                href="/memories/new"
                className="text-sm font-semibold text-on-tertiary-fixed-variant hover:underline inline-flex items-center gap-1"
              >
                Gieo ký ức kèm nhạc <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="bg-primary-fixed/40 rounded-2xl p-8 shadow-sm flex flex-col justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface text-on-primary-fixed-variant text-xs font-medium mb-4">
                  <Heart className="w-3.5 h-3.5" />
                  Kết nối riêng tư
                </span>
                <h3 className="font-display text-xl font-medium text-on-surface mb-3">
                  Vườn chung với người thương
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Cùng người yêu hoặc hội bạn thân gieo trồng một khu vườn bí
                  mật. Nơi chỉ có hai bạn cùng tưới tắm và viết tiếp câu chuyện.
                </p>
              </div>
              <Link
                href="/garden"
                className="text-sm font-semibold text-on-primary-fixed-variant hover:underline inline-flex items-center gap-1"
              >
                Vào khu vườn riêng <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 03 / Bảng giá tóm tắt */}
      <section className="w-full py-16 lg:py-24 bg-surface-container-low">
        <div className="max-w-5xl mx-auto px-6 lg:px-12">
          <div className="text-center max-w-xl mx-auto mb-12">
            <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">
              03 / Bảng giá
            </p>
            <h2 className="font-display text-3xl font-medium text-on-surface mb-3">
              Chọn khu vườn phù hợp với bạn
            </h2>
            <p className="text-on-surface-variant">
              Bắt đầu gieo hạt miễn phí, nâng cấp bất cứ lúc nào khi khu vườn
              của bạn lớn dần.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            <div className="bg-surface rounded-2xl p-8 shadow-sm flex flex-col justify-between gap-8">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-surface-container-high text-on-surface-variant text-xs font-medium mb-4">
                  Miễn phí
                </span>
                <h3 className="font-display text-2xl font-medium text-on-surface mb-2">
                  Gói Hạt Mầm
                </h3>
                <p className="font-display text-4xl font-semibold text-on-surface mb-6">
                  0đ<span className="text-sm font-sans text-on-surface-variant">/tháng</span>
                </p>
                <ul className="flex flex-col gap-3 text-sm text-on-surface-variant">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span>Tối đa 100 ký ức & 1 GB ảnh</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span>3 luống cây & 1 vườn chung với bạn bè</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span>Gắn nhạc Spotify & phim Nguồn C</span>
                  </li>
                </ul>
              </div>
              <Link
                href={startHref}
                className="w-full inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-surface-container-high text-on-surface text-sm font-semibold hover:bg-surface-container-highest transition-colors"
              >
                Bắt đầu miễn phí
              </Link>
            </div>

            <div className="bg-primary text-on-primary rounded-2xl p-8 shadow-xl flex flex-col justify-between gap-8">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed text-xs font-semibold mb-4">
                  Phổ biến nhất
                </span>
                <h3 className="font-display text-2xl font-medium mb-2">
                  Gói Khu Vườn Nở Hoa
                </h3>
                <p className="font-display text-4xl font-semibold mb-6">
                  49.000đ
                  <span className="text-sm font-sans opacity-80">/tháng</span>
                </p>
                <ul className="flex flex-col gap-3 text-sm text-on-primary/90">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-primary-fixed shrink-0" />
                    <span>Không giới hạn ký ức, cây & ảnh chất lượng gốc</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-primary-fixed shrink-0" />
                    <span>Nhiều vườn chung với người thương & bạn thân</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-primary-fixed shrink-0" />
                    <span>Nhắc nhớ “Ngày này năm xưa” mỗi sáng</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/pricing"
                className="w-full inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-surface text-primary text-sm font-semibold hover:bg-primary-fixed hover:text-on-primary-fixed transition-colors shadow-md"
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
