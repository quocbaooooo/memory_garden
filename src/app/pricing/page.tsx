"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Flower2,
  Info,
  Sprout,
} from "lucide-react";

export default function PricingPage() {
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");

  const domHoaPrice = cycle === "yearly" ? "39.000đ" : "49.000đ";
  const domHoaSub =
    cycle === "yearly"
      ? "Tiết kiệm 120.000đ khi thanh toán 468.000đ/năm"
      : "Thanh toán linh hoạt theo từng tháng";

  const triuQuaPrice = cycle === "yearly" ? "79.000đ" : "99.000đ";
  const triuQuaSub =
    cycle === "yearly"
      ? "Tiết kiệm 240.000đ kèm quà tặng photobook mùa thu"
      : "Đã bao gồm chi phí in ấn & giao tận tay";

  return (
    <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-16 overflow-hidden">
      {/* Ambient Glow Orbs */}
      <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-[600px] h-[320px] bg-secondary-container/35 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-80 -right-24 w-80 h-80 bg-tertiary-fixed/40 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-[680px] -left-20 w-80 h-80 bg-primary-fixed/40 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Hero & Billing Cycle Toggle */}
      <section className="flex flex-col items-center text-center max-w-3xl mx-auto mb-12">
        <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-surface-container-low text-primary shadow-sm mb-4 text-xs font-semibold">
          <Sprout className="w-4 h-4" />
          <span>Ươm mầm tự nhiên • Không ràng buộc thẻ tín dụng</span>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-on-surface mb-3">
          Chọn cách vườn của bạn nở hoa 🌿
        </h1>

        <p className="text-base sm:text-lg text-secondary max-w-2xl mb-8">
          Bắt đầu miễn phí, nâng cấp khi bạn muốn vườn lớn hơn, đẹp hơn và gom
          trọn vẹn những thước phim thanh xuân.
        </p>

        {/* Toggle */}
        <div className="inline-flex items-center p-1.5 rounded-full bg-surface-container shadow-inner">
          <button
            type="button"
            onClick={() => setCycle("monthly")}
            className={`px-6 py-2 rounded-full text-sm font-semibold transition-all ${
              cycle === "monthly"
                ? "bg-surface-container-lowest text-on-surface shadow-sm"
                : "text-secondary hover:text-on-surface"
            }`}
          >
            Theo tháng
          </button>
          <button
            type="button"
            onClick={() => setCycle("yearly")}
            className={`flex items-center gap-1.5 px-6 py-2 rounded-full text-sm font-semibold transition-all ${
              cycle === "yearly"
                ? "bg-surface-container-lowest text-on-surface shadow-sm"
                : "text-secondary hover:text-on-surface"
            }`}
          >
            <span>Theo năm</span>
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] bg-secondary-container text-on-secondary-container">
              <span>-20%</span>
              <span className="hidden sm:inline">• Tặng hạt Mùa Thu 🍂</span>
            </span>
          </button>
        </div>
      </section>

      {/* 3 Pricing Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch mb-10">
        {/* Tier 1: Mầm Xanh */}
        <div className="flex flex-col justify-between p-7 rounded-[22px] bg-surface-container-lowest shadow-[0_8px_28px_rgba(45,42,38,0.05)] hover:-translate-y-1 transition-all">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="w-12 h-12 rounded-2xl bg-surface-container-low flex items-center justify-center text-primary">
                <Sprout className="w-6 h-6" />
              </span>
              <span className="px-3 py-1 rounded-full text-xs bg-surface-container text-secondary font-medium">
                Khởi đầu dịu dàng
              </span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-on-surface mb-1">
              Mầm Xanh
            </h2>
            <p className="text-sm text-secondary mb-6">
              Gieo những hạt giống đầu tiên.
            </p>
            <div className="flex items-baseline gap-1 mb-8">
              <span className="font-display text-4xl font-semibold text-on-surface">
                0đ
              </span>
              <span className="text-sm text-secondary">/tháng</span>
            </div>
            <ul className="space-y-3.5 mb-8 text-sm text-on-surface">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  <strong>100</strong> ký ức tươi mới
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  <strong>3 cây</strong> trong khu vườn tâm hồn
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>1 vườn chung kết nối bạn thân</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>Gắn nhạc Spotify &amp; phim Nguồn C</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  Dung lượng lưu trữ <strong>1 GB</strong> ảnh
                </span>
              </li>
            </ul>
          </div>
          <Link
            href="/register"
            className="w-full inline-flex items-center justify-center text-sm font-semibold py-3 rounded-xl bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors"
          >
            Bắt đầu miễn phí
          </Link>
        </div>

        {/* Tier 2: Đơm Hoa (Highlighted) */}
        <div className="relative flex flex-col justify-between p-7 rounded-[22px] bg-primary-fixed/25 shadow-[0_12px_36px_rgba(55,102,56,0.12)] md:-translate-y-2 hover:-translate-y-3 transition-all border border-primary/20">
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-semibold bg-primary text-on-primary shadow-sm flex items-center gap-1 whitespace-nowrap">
            <Flower2 className="w-3.5 h-3.5" />
            <span>Được gieo nhiều nhất 🌱</span>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4 pt-2">
              <span className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center">
                <Flower2 className="w-6 h-6" />
              </span>
              <span className="px-3 py-1 rounded-full text-xs bg-primary/10 text-primary font-semibold">
                Bình yên &amp; Đầy đặn
              </span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-on-surface mb-1">
              Đơm Hoa
            </h2>
            <p className="text-sm text-secondary mb-6">
              Cho những khu vườn lớn và năm tháng rực rỡ.
            </p>
            <div className="flex items-baseline gap-1 mb-1">
              <span className="font-display text-4xl font-semibold text-primary">
                {domHoaPrice}
              </span>
              <span className="text-sm text-secondary">/tháng</span>
            </div>
            <p className="text-xs text-secondary mb-6">{domHoaSub}</p>
            <ul className="space-y-3.5 mb-8 text-sm text-on-surface">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  <strong>Ký ức không giới hạn</strong> số lượng
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  Tất cả giống hoa &amp; theme độc quyền (Hướng Dương, Lavender,
                  Mùa Thu...)
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  Dung lượng lưu trữ rộng mở <strong>50 GB</strong>
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  Vườn chung <strong>không giới hạn</strong> người thương
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  Hộp thời gian <strong>&ldquo;Ngày này năm xưa&rdquo;</strong>{" "}
                  trọn vẹn
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>Tải video kỷ niệm chuẩn HD &amp; âm thanh trong trẻo</span>
              </li>
            </ul>
          </div>
          <Link
            href="/register"
            className="w-full inline-flex items-center justify-center gap-1.5 text-sm font-semibold py-3.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container shadow-[0_8px_20px_rgba(55,102,56,0.22)] transition-all"
          >
            <span>Nâng cấp Premium</span>
            <Sprout className="w-4 h-4" />
          </Link>
        </div>

        {/* Tier 3: Trĩu Quả */}
        <div className="flex flex-col justify-between p-7 rounded-[22px] bg-surface-container-lowest shadow-[0_8px_28px_rgba(45,42,38,0.05)] hover:-translate-y-1 transition-all">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="w-12 h-12 rounded-2xl bg-secondary-container/60 flex items-center justify-center text-on-secondary-container">
                <BookOpen className="w-6 h-6" />
              </span>
              <span className="px-3 py-1 rounded-full text-xs bg-secondary-container/40 text-on-secondary-container font-medium">
                Chạm vào thực tế
              </span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-on-surface mb-1">
              Trĩu Quả
            </h2>
            <p className="text-sm text-secondary mb-6">
              Chạm vào ký ức thực, cầm trên tay cuốn sách thanh xuân.
            </p>
            <div className="flex items-baseline gap-1 mb-1">
              <span className="font-display text-4xl font-semibold text-on-surface">
                {triuQuaPrice}
              </span>
              <span className="text-sm text-secondary">/tháng</span>
            </div>
            <p className="text-xs text-secondary mb-6">{triuQuaSub}</p>
            <ul className="space-y-3.5 mb-8 text-sm text-on-surface">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  <strong>Mọi đặc quyền</strong> của gói Đơm Hoa
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  Tặng <strong>01 Photobook ký ức/năm</strong> bìa vải thô cao
                  cấp
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  Xuất video kỷ niệm dạng thước phim <strong>chuẩn 4K</strong>
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>Bộ thiệp bưu thiếp in hoa khô ép thủ công</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>Huy hiệu Người Bảo Trợ Khu Vườn đặc biệt</span>
              </li>
            </ul>
          </div>
          <Link
            href="/register"
            className="w-full inline-flex items-center justify-center text-sm font-semibold py-3 rounded-xl bg-surface-container-high text-on-surface hover:bg-surface-variant transition-colors"
          >
            Chọn gói này ✨
          </Link>
        </div>
      </section>

      <div className="text-center text-sm text-secondary mb-14">
        <span className="inline-flex items-center gap-1.5 opacity-90">
          <Info className="w-4 h-4" />
          <span>
            Lưu ý nhỏ: Mức phí và giới hạn trên là biểu phí thử nghiệm để người
            chăm vườn trải nghiệm, bạn luôn có thể hủy bất kỳ lúc nào.
          </span>
        </span>
      </div>

      {/* Feature Comparison Table */}
      <section className="mb-14">
        <div className="text-center mb-6">
          <span className="text-xs text-primary uppercase tracking-wider font-semibold">
            Chi tiết từng luống đất
          </span>
          <h2 className="font-display text-3xl font-semibold text-on-surface mt-1">
            So sánh các đặc quyền khu vườn
          </h2>
        </div>

        <div className="w-full overflow-x-auto rounded-[20px] bg-surface-container-lowest shadow-[0_4px_24px_rgba(45,42,38,0.04)]">
          <table className="w-full min-w-[620px] text-left">
            <thead>
              <tr className="bg-surface-container-low text-on-surface text-sm font-semibold">
                <th className="py-4 px-6 w-2/5">Tính năng chăm sóc</th>
                <th className="py-4 px-4 text-center w-1/5">Mầm Xanh</th>
                <th className="py-4 px-4 text-center w-1/5 bg-primary-fixed/30 text-primary">
                  Đơm Hoa
                </th>
                <th className="py-4 px-4 text-center w-1/5">Trĩu Quả</th>
              </tr>
            </thead>
            <tbody className="text-sm text-on-surface">
              <tr className="hover:bg-surface-container-low/40">
                <td className="py-4 px-6 font-medium">
                  Số lượng ký ức lưu trữ
                </td>
                <td className="py-4 px-4 text-center text-secondary">
                  100 ký ức
                </td>
                <td className="py-4 px-4 text-center font-semibold text-primary bg-primary-fixed/10">
                  Không giới hạn
                </td>
                <td className="py-4 px-4 text-center font-semibold text-primary">
                  Không giới hạn
                </td>
              </tr>
              <tr className="bg-surface-container-low/20 hover:bg-surface-container-low/50">
                <td className="py-4 px-6 font-medium">
                  Dung lượng ảnh &amp; video
                </td>
                <td className="py-4 px-4 text-center text-secondary">1 GB</td>
                <td className="py-4 px-4 text-center font-medium bg-primary-fixed/10">
                  50 GB
                </td>
                <td className="py-4 px-4 text-center font-medium">100 GB</td>
              </tr>
              <tr className="hover:bg-surface-container-low/40">
                <td className="py-4 px-6 font-medium">
                  Bộ sưu tập giống cây &amp; theme
                </td>
                <td className="py-4 px-4 text-center text-secondary">
                  3 cây cơ bản
                </td>
                <td className="py-4 px-4 text-center font-medium bg-primary-fixed/10">
                  Đầy đủ 20+ giống hoa &amp; theme
                </td>
                <td className="py-4 px-4 text-center font-medium">
                  Đầy đủ + Chủ đề độc quyền
                </td>
              </tr>
              <tr className="bg-surface-container-low/20 hover:bg-surface-container-low/50">
                <td className="py-4 px-6 font-medium">
                  Gắn nhạc tâm trạng Spotify
                </td>
                <td className="py-4 px-4 text-center">
                  <Check className="w-5 h-5 text-primary mx-auto" />
                </td>
                <td className="py-4 px-4 text-center text-primary bg-primary-fixed/10 font-medium">
                  Chất lượng cao
                </td>
                <td className="py-4 px-4 text-center text-primary font-medium">
                  Chất lượng cao
                </td>
              </tr>
              <tr className="hover:bg-surface-container-low/40">
                <td className="py-4 px-6 font-medium">
                  Hộp thời gian &ldquo;Ngày này năm xưa&rdquo;
                </td>
                <td className="py-4 px-4 text-center text-secondary">
                  30 ngày gần nhất
                </td>
                <td className="py-4 px-4 text-center text-primary bg-primary-fixed/10 font-medium">
                  Mọi năm tháng
                </td>
                <td className="py-4 px-4 text-center text-primary font-medium">
                  Mọi năm tháng
                </td>
              </tr>
              <tr className="bg-surface-container-low/20 hover:bg-surface-container-low/50">
                <td className="py-4 px-6 font-medium">
                  Sách ảnh Photobook in giấy mỹ thuật
                </td>
                <td className="py-4 px-4 text-center text-secondary">—</td>
                <td className="py-4 px-4 text-center text-secondary bg-primary-fixed/10">
                  Đặt mua riêng (-15%)
                </td>
                <td className="py-4 px-4 text-center font-semibold text-primary">
                  Tặng 1 cuốn/năm (Freeship)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Scrapbook Visual Intermission */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-14">
        <div className="relative rounded-[22px] overflow-hidden shadow-[0_6px_20px_rgba(45,42,38,0.06)] h-56 bg-surface-container">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt="Những cuốn sách thanh xuân lưu lại trên kệ gỗ"
            className="w-full h-full object-cover"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuB4OBMvJwgp-CN8v7LrOoh2AESEDzpYwj7ZJZWtCpWlG7G8cRmt-EJwNtvzEw-_HQWQTTs11kyp3caOahJlOUSmBRwpFRHeIusn68TPfxCi-IcXUxa1zy7jjYw3dUDsb-YxzY31_DDdT_pvGX-dVrimduVbaDotCwIqZPjKuNYAiyE3_p6ztbzkPjvKdkcAFS3I4nGAsU5dKKywTv7KX6z2iYTRXulXQ1bMPpeUVV_J"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-on-surface/70 via-transparent to-transparent flex items-end p-5">
            <p className="font-display text-xl font-medium text-surface">
              Những cuốn sách thanh xuân lưu lại trên kệ gỗ
            </p>
          </div>
        </div>

        <div className="relative rounded-[22px] overflow-hidden shadow-[0_6px_20px_rgba(45,42,38,0.06)] h-56 bg-surface-container">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt="Cùng người thương ươm mầm ký ức chung"
            className="w-full h-full object-cover"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuBNo0WoB1tYe7C3G3QFnxKQWm61Rg5Y6wGJJ4ufaawZd4p7R59ZzHg0mnBMFaDH1hLNfQaPpWRYfVp1_PgtQWHuM8_2Cwj6njCWbqpjKPpRb74lill-p76RE8kZPs6hx15K3Nh1A_l7riuoFlBR_fnrg9BliuajEukaik7XT0W-54qVIaJxyUMfcN8Ox4D5ym2z0znyxiAcmCj5UdLaa2OviKRFPuORqx0d73fe2R6J"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-on-surface/70 via-transparent to-transparent flex items-end p-5">
            <p className="font-display text-xl font-medium text-surface">
              Cùng người thương ươm mầm ký ức chung
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto mb-14">
        <div className="text-center mb-6">
          <span className="text-xs text-primary uppercase tracking-wider font-semibold">
            Tâm tình thân mật
          </span>
          <h2 className="font-display text-3xl font-semibold text-on-surface mt-1">
            Góc giải đáp những băn khoăn
          </h2>
        </div>

        <div className="space-y-4">
          <details className="group p-6 rounded-[20px] bg-surface-container-lowest shadow-[0_4px_16px_rgba(45,42,38,0.04)] cursor-pointer">
            <summary className="flex items-center justify-between font-display text-lg font-medium text-on-surface list-none">
              <span>Hủy Premium lúc nào cũng được phải không?</span>
              <ChevronDown className="w-5 h-5 text-secondary group-open:rotate-180 transition-transform" />
            </summary>
            <div className="pt-3 text-sm text-secondary leading-relaxed">
              Đúng vậy, bạn có thể dừng bất cứ lúc nào chỉ với một chạm trong
              phần cài đặt khu vườn. Không có bất kỳ ràng buộc hay khoản phí ẩn
              nào phát sinh.
            </div>
          </details>

          <details className="group p-6 rounded-[20px] bg-surface-container-lowest shadow-[0_4px_16px_rgba(45,42,38,0.04)] cursor-pointer">
            <summary className="flex items-center justify-between font-display text-lg font-medium text-on-surface list-none">
              <span>
                Ảnh và ký ức của tôi có bị xóa khi hết hạn Premium không?
              </span>
              <ChevronDown className="w-5 h-5 text-secondary group-open:rotate-180 transition-transform" />
            </summary>
            <div className="pt-3 text-sm text-secondary leading-relaxed">
              Tuyệt đối không! Toàn bộ ký ức bạn đã gieo đều được giữ an toàn
              vĩnh viễn trong khu vườn. Bạn chỉ tạm thời không thể tải thêm ảnh
              mới nếu tổng dung lượng đang vượt quá 1 GB của gói miễn phí.
            </div>
          </details>

          <details className="group p-6 rounded-[20px] bg-surface-container-lowest shadow-[0_4px_16px_rgba(45,42,38,0.04)] cursor-pointer">
            <summary className="flex items-center justify-between font-display text-lg font-medium text-on-surface list-none">
              <span>Tôi có thể thanh toán bằng phương thức gì?</span>
              <ChevronDown className="w-5 h-5 text-secondary group-open:rotate-180 transition-transform" />
            </summary>
            <div className="pt-3 text-sm text-secondary leading-relaxed">
              Memory Garden hỗ trợ ví điện tử MoMo, quét mã chuyển khoản nhanh
              VietQR không mất phí, ví ZaloPay cũng như thẻ ATM và thẻ tín dụng
              / ghi nợ nội địa &amp; quốc tế.
            </div>
          </details>
        </div>
      </section>

      {/* Risk-free CTA Banner */}
      <section className="relative overflow-hidden rounded-[24px] bg-secondary-container/45 p-8 md:p-12 text-center shadow-[0_8px_32px_rgba(45,42,38,0.06)]">
        <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-surface-container-lowest flex items-center justify-center text-primary shadow-sm mb-4">
            <Flower2 className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-on-surface mb-2">
            Chưa chắc chắn? Trồng thử 7 ngày Premium miễn phí 🌱
          </h2>
          <p className="text-sm sm:text-base text-secondary mb-6">
            Cứ thong thả gieo thử vài mầm cây, ngắm nhìn khu vườn lớn lên trước
            khi quyết định đồng hành lâu dài cùng tụi mình. Hoàn toàn không cần
            thẻ ngân hàng.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-primary text-on-primary text-sm font-semibold shadow-[0_8px_20px_rgba(55,102,56,0.22)] hover:bg-primary-container transition-all"
          >
            <span>Dùng thử 7 ngày miễn phí</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
