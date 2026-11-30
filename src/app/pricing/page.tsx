import Link from "next/link";
import { CheckCircle2, Flower2, Sprout } from "lucide-react";

export default function PricingPage() {
  return (
    <div className="max-w-5xl mx-auto px-6 lg:px-12 py-14 flex flex-col gap-12">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed/60 text-on-primary-fixed text-xs font-semibold mb-3">
          <Sprout className="w-3.5 h-3.5" />
          Bảng giá chăm sóc vườn
        </span>
        <h1 className="font-display text-4xl font-semibold text-on-surface mb-3">
          Chọn khu vườn phù hợp với bạn
        </h1>
        <p className="text-on-surface-variant">
          Bắt đầu gieo hạt miễn phí với đầy đủ tính năng lưu ảnh, nhạc Spotify và
          phim TMDB. Nâng cấp bất cứ khi nào khu vườn của bạn lớn dần.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
        <div className="bg-surface-container-lowest rounded-3xl p-8 shadow-sm border border-outline-variant/20 flex flex-col justify-between gap-8">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="px-3 py-1 rounded-full bg-surface-container-high text-on-surface-variant text-xs font-semibold">
                Gói Free
              </span>
              <Sprout className="w-6 h-6 text-primary" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-on-surface mb-2">
              Gói Hạt Mầm
            </h2>
            <p className="font-display text-4xl font-semibold text-on-surface mb-6">
              0đ<span className="text-sm font-sans text-on-surface-variant">/tháng</span>
            </p>
            <ul className="flex flex-col gap-3 text-sm text-on-surface-variant">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>Tối đa 100 ký ức trong vườn</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>Tối đa 3 cây ký ức (Hướng dương, Xương rồng, Lavender)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>1 vườn chung với người thương / bạn thân</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>1 GB lưu trữ ảnh (tối đa 10 ảnh/ký ức, 5 MB/ảnh)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>Gắn nhạc Spotify, phim TMDB & xem Ngày này năm xưa</span>
              </li>
            </ul>
          </div>
          <Link
            href="/register"
            className="w-full inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-surface-container-high text-on-surface text-sm font-semibold hover:bg-surface-container-highest transition-colors"
          >
            Bắt đầu miễn phí
          </Link>
        </div>

        <div className="bg-primary text-on-primary rounded-3xl p-8 shadow-xl flex flex-col justify-between gap-8">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed text-xs font-semibold">
                Phổ biến nhất
              </span>
              <Flower2 className="w-6 h-6 text-primary-fixed" />
            </div>
            <h2 className="font-display text-2xl font-semibold mb-2">
              Gói Khu Vườn Nở Hoa
            </h2>
            <p className="font-display text-4xl font-semibold mb-6">
              49.000đ<span className="text-sm font-sans opacity-80">/tháng</span>
            </p>
            <ul className="flex flex-col gap-3 text-sm text-on-primary/90">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary-fixed shrink-0" />
                <span>Không giới hạn số lượng ký ức và số cây trong vườn</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary-fixed shrink-0" />
                <span>Mở rộng không giới hạn vườn chung với bạn bè</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary-fixed shrink-0" />
                <span>Lưu trữ ảnh và video chất lượng cao không giới hạn</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary-fixed shrink-0" />
                <span>Chủ đề vườn theo mùa & nhắc nhớ mỗi sáng</span>
              </li>
            </ul>
          </div>
          <Link
            href="/register"
            className="w-full inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-surface text-primary text-sm font-semibold hover:bg-primary-fixed hover:text-on-primary-fixed transition-colors shadow-md"
          >
            Trồng khu vườn nở hoa
          </Link>
        </div>
      </div>
    </div>
  );
}
