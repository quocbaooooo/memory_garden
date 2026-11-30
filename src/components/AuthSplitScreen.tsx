"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2, Lock, Mail, ShieldCheck, User } from "lucide-react";

export function AuthSplitScreen({
  defaultTab = "login",
  redirectTo = "/garden",
}: {
  defaultTab?: "login" | "register";
  redirectTo?: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">(defaultTab);

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Register state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError("");
    try {
      const result = await signIn("credentials", {
        email: loginEmail,
        password: loginPassword,
        redirect: false,
      });
      if (result?.error) {
        setLoginError("Email hoặc mật khẩu chưa đúng. Bạn kiểm tra lại nhé.");
      } else {
        router.push(redirectTo);
        router.refresh();
      }
    } catch {
      setLoginError("Có lỗi xảy ra khi đăng nhập.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setRegLoading(true);
    setRegError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: regName,
          email: regEmail,
          password: regPassword,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setRegError(data.error ?? "Không thể đăng ký tài khoản.");
        setRegLoading(false);
        return;
      }
      const loginResult = await signIn("credentials", {
        email: regEmail,
        password: regPassword,
        redirect: false,
      });
      if (loginResult?.error) {
        setTab("login");
      } else {
        router.push(redirectTo);
        router.refresh();
      }
    } catch {
      setRegError("Có lỗi kết nối khi tạo tài khoản.");
    } finally {
      setRegLoading(false);
    }
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 lg:py-12 min-h-[calc(100vh-10rem)] flex items-center justify-center">
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* CỘT TRÁI: MINH HỌA KHU VƯỜN & CẢM XÚC */}
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6 lg:pr-4">
          <div className="inline-flex items-center gap-2 self-start bg-secondary-container/70 border border-secondary-fixed/80 px-3.5 py-1.5 rounded-full text-xs font-medium text-on-secondary-fixed shadow-xs">
            <span>🌿</span>
            <span>Không gian riêng tư cho tâm hồn</span>
            <span className="opacity-50">•</span>
            <span>Dành riêng cho Gen Z Việt Nam</span>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] leading-[1.22] font-semibold text-on-surface">
              Mỗi ký ức là một{" "}
              <span className="italic text-primary font-normal">hạt giống</span>{" "}
              — vườn của bạn vẫn đang chờ bạn quay lại.
            </h1>
            <p className="text-on-surface-variant text-base sm:text-lg leading-relaxed max-w-lg">
              Nơi cất giữ những tấm ảnh film, bài hát bạn từng nghe đi nghe lại
              vào một chiều mưa, và bộ phim cùng người ấy xem năm mười tám
              tuổi.
            </p>
          </div>

          {/* Cụm Polaroid & Trình phát nhạc bay bổng */}
          <div className="relative py-4 my-1">
            <div className="absolute -top-8 -left-8 w-44 h-44 bg-secondary-container/50 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-6 right-6 w-48 h-48 bg-tertiary-fixed/70 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-wrap sm:flex-nowrap items-center justify-start gap-4">
              {/* Polaroid */}
              <div className="w-44 sm:w-48 bg-surface-container-lowest p-3 pt-3.5 pb-4 rounded-xl shadow-[0_10px_28px_rgba(45,42,38,0.08)] -rotate-3 hover:rotate-0 transition-transform duration-300 border border-outline-variant/20">
                <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-surface-container-low">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt="Hoàng hôn và bạn bè"
                    className="w-full h-full object-cover"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuBVBFuDfhkP7nW7kejQAcoGRocCRYoKt9zOhq7n-3xxhZ_siLLBH1z5K7uNGhZHmw_gBC6meTrUm6ievZZhBOpYRksAew5WvymjORa7YImEPrXoq8eDbZZAm1EWxslWYZEqQmgn18465KzhuO6mJ6RzCzqSZLva3V92_TLD7DybUJ8Qnb0r0jTDKWPn0luKWJ_8-nf9QKFqwx7u9y2avjx6KofwIIux3ztVJfeeYmu2"
                  />
                  <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/45 backdrop-blur-md text-[10px] font-medium text-white flex items-center gap-1">
                    <span>🌸</span> Đang nở
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-on-surface">
                      Hoàng hôn Bãi Sao
                    </p>
                    <p className="text-[10px] text-on-surface-variant">
                      18 Thg 10 • Phú Quốc
                    </p>
                  </div>
                  <span className="text-xs">✨</span>
                </div>
              </div>

              {/* Thẻ bài hát nổi */}
              <div className="w-52 sm:w-56 bg-surface-container-lowest/95 backdrop-blur-md p-3.5 rounded-2xl shadow-[0_10px_28px_rgba(45,42,38,0.08)] rotate-3 hover:rotate-0 transition-transform duration-300 border border-primary-fixed/60 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-primary-fixed flex items-center justify-center text-primary shrink-0 relative overflow-hidden">
                    <span className="text-base">🎵</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-on-surface truncate">
                      Nàng Thơ
                    </p>
                    <p className="text-[10px] text-on-surface-variant truncate">
                      Hoàng Dũng • Ký ức #14
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-1 px-2 py-1.5 bg-primary-fixed/30 rounded-lg">
                  <span className="w-1 h-3 rounded-full bg-primary/60" />
                  <span className="w-1 h-5 rounded-full bg-primary" />
                  <span className="w-1 h-2 rounded-full bg-primary/60" />
                  <span className="w-1 h-4 rounded-full bg-primary" />
                  <span className="w-1 h-6 rounded-full bg-primary animate-pulse" />
                  <span className="w-1 h-3 rounded-full bg-primary/60" />
                  <span className="text-[10px] text-primary font-mono pl-1">
                    02:14
                  </span>
                </div>
                <p className="text-[10px] text-on-surface-variant italic line-clamp-1 border-t border-outline-variant/20 pt-1.5">
                  “Em ngày xưa rực rỡ như nắng mai...”
                </p>
              </div>
            </div>
          </div>

          {/* Cộng đồng & Thống kê */}
          <div className="pt-1 flex items-center gap-4">
            <div className="flex -space-x-2.5 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="Linh"
                className="inline-block h-10 w-10 rounded-full ring-2 ring-surface object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAQA7C4XLTbKyJ9Rzw4PJ3jLPDwefukoVhslj0oEOCIEPoNDI53VsQ5fcZ4OKbYxJo4vjLZ6GIC4RZnbqWAxSbMXkCMk0QCied9Q4IEKRXkB0CMIpwCiLAlhokZy7NVBbDm1coWiHms8IOxdgjkYtsb2XYSuKw6a9m3m6k7e41m3DrXAX8YThwXW9si0O_9SlU94m3RJeEOQVcLmgJVTkXUMRllFZbGntShz59qGviK"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="Nam"
                className="inline-block h-10 w-10 rounded-full ring-2 ring-surface object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBpXc1rXOcSLm7l17jSEf8nlDzqr1DYX-AYqeYmWA3lyaxst5iWIW2ADqwYr5Sbs-0Is8tm6-O9TJGV5KR2dY14YNfcRTUk93qJlCcFjeCBPstcxDTPQbmsURV13XKyzUWjnFaQgYKcCHLinvNksmMbPq52pidElfnqtzmtAj0RYdZ_J9aYX2q7nFstmXBkl6euPoYR4khP3A1qiSLhWMNN_lFhgxMHz_HlT-44eECO"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="Phương"
                className="inline-block h-10 w-10 rounded-full ring-2 ring-surface object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAziHwiOisZv1DfMUA_pt1Zhy3Tlsw8cVGPpBdF_v3Ifkv_AAboQXu_yEwEs0R3qJ83IAlO3b-zs0c15hwpOuy7vTgo7IpftAtGkA4WB3tC9hyIqynu09_YlGDobIpgxmglixzazwqXd3k9309QcclZUQRXj5pogC-CZa6cVbuVi3lqjEd-YO881S7vPy--TZ8swuU7aMKyyV-g2kt-i7mtzlpUNLE89dGAEW7Y8U3I"
              />
              <div className="h-10 w-10 rounded-full bg-tertiary-fixed ring-2 ring-surface flex items-center justify-center text-xs font-semibold text-on-tertiary-fixed">
                +12k
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1">
                <span className="text-amber-500 text-xs">★★★★★</span>
                <span className="text-xs font-semibold text-on-surface">
                  4.9/5
                </span>
              </div>
              <p className="text-xs text-on-surface-variant">
                <strong className="text-on-surface font-semibold">
                  12.400+
                </strong>{" "}
                bạn trẻ đang chăm sóc khu vườn của riêng mình
              </p>
            </div>
          </div>

          <div className="bg-surface-container-lowest/75 border border-outline-variant/30 p-3.5 rounded-2xl flex items-center gap-3 text-xs text-on-surface-variant max-w-md">
            <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center text-sm shrink-0">
              🌱
            </div>
            <p className="leading-relaxed">
              <strong className="text-on-surface">Ghi nhớ dịu dàng:</strong>{" "}
              Mỗi tài khoản mới có sẵn{" "}
              <strong>100 ký ức, 3 luống cây &amp; 1 GB ảnh</strong> miễn phí.
            </p>
          </div>
        </div>

        {/* CỘT PHẢI: THẺ ĐĂNG NHẬP / ĐĂNG KÝ */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="bg-surface-container-lowest/95 backdrop-blur-md rounded-[24px] p-6 sm:p-8 shadow-[0_12px_36px_rgba(45,42,38,0.08)] border border-outline-variant/25 relative">
            <div className="absolute -top-3.5 -right-3.5 w-9 h-9 rounded-full bg-primary-fixed border border-primary/20 flex items-center justify-center text-sm shadow-xs select-none">
              🌿
            </div>

            {/* Tabs */}
            <div className="flex p-1 bg-surface-container-low rounded-2xl mb-6 border border-outline-variant/20">
              <button
                type="button"
                onClick={() => setTab("login")}
                className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all ${
                  tab === "login"
                    ? "bg-surface-container-lowest text-on-surface shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Đăng nhập vào vườn
              </button>
              <button
                type="button"
                onClick={() => setTab("register")}
                className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all ${
                  tab === "register"
                    ? "bg-surface-container-lowest text-on-surface shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Tạo vườn mới 🌱
              </button>
            </div>

            {tab === "login" ? (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h2 className="font-display text-2xl sm:text-[26px] font-semibold text-on-surface">
                    Chào mừng bạn trở lại 🌿
                  </h2>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Đăng nhập để tiếp tục chăm vườn ký ức của bạn.
                  </p>
                </div>

                {/* Social Login */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => signIn("google", { redirectTo })}
                    className="w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl border border-outline-variant/40 bg-surface-container-lowest hover:bg-surface-container-low text-on-surface font-medium text-xs sm:text-sm transition-all shadow-2xs"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"
                        fill="#4285F4"
                      />
                      <path
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.25 21.37 7.32 24 12 24z"
                        fill="#34A853"
                      />
                      <path
                        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.16 0 9.98 0 12s.46 3.84 1.26 5.42l4.02-3.15z"
                        fill="#FBBC05"
                      />
                      <path
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.32 0 3.25 2.63 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                        fill="#EA4335"
                      />
                    </svg>
                    <span>Tiếp tục với Google</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      signIn("facebook", { redirectTo })
                    }
                    className="w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl border border-outline-variant/40 bg-surface-container-lowest hover:bg-surface-container-low text-on-surface font-medium text-xs sm:text-sm transition-all shadow-2xs"
                  >
                    <svg
                      className="w-4 h-4 fill-[#1877F2] shrink-0"
                      viewBox="0 0 24 24"
                    >
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                    <span>Tiếp tục với Facebook</span>
                  </button>
                </div>

                <div className="relative flex items-center justify-center">
                  <div className="border-t border-outline-variant/30 w-full" />
                  <span className="bg-surface-container-lowest px-3 text-[11px] font-medium text-on-surface-variant uppercase tracking-wider shrink-0">
                    hoặc đăng nhập bằng email
                  </span>
                  <div className="border-t border-outline-variant/30 w-full" />
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-on-surface">
                      Email <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        placeholder="ban@email.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-surface border border-outline-variant/40 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-sm outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-on-surface">
                      Mật khẩu <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showLoginPwd ? "text" : "password"}
                        required
                        placeholder="Nhập mật khẩu..."
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full pl-10 pr-16 py-2.5 bg-surface border border-outline-variant/40 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-sm outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPwd((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 text-[11px] font-medium text-on-surface-variant hover:text-primary rounded-lg"
                      >
                        {showLoginPwd ? "Ẩn" : "Hiện"}
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <p className="text-xs font-medium text-error bg-error-container/60 px-3 py-2 rounded-lg">
                      {loginError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {loginLoading && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    <span>
                      {loginLoading ? "Đang vào vườn..." : "Đăng nhập vào vườn →"}
                    </span>
                  </button>
                </form>

                <div className="text-center pt-2 border-t border-outline-variant/20">
                  <p className="text-xs text-on-surface-variant">
                    Chưa có vườn ký ức của riêng bạn?{" "}
                    <button
                      type="button"
                      onClick={() => setTab("register")}
                      className="text-primary font-semibold hover:underline"
                    >
                      Tạo vườn miễn phí 🌱
                    </button>
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h2 className="font-display text-2xl sm:text-[26px] font-semibold text-on-surface">
                    Gieo mầm vườn mới 🌱
                  </h2>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Chỉ mất 30 giây để sở hữu một mảnh vườn riêng cho tâm hồn
                    bạn.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => signIn("google", { redirectTo })}
                    className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-outline-variant/40 bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium"
                  >
                    Google
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      signIn("facebook", { redirectTo })
                    }
                    className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-outline-variant/40 bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium"
                  >
                    Facebook
                  </button>
                </div>

                <div className="relative flex items-center justify-center">
                  <div className="border-t border-outline-variant/30 w-full" />
                  <span className="bg-surface-container-lowest px-3 text-[11px] font-medium text-on-surface-variant uppercase tracking-wider shrink-0">
                    hoặc đăng ký bằng email
                  </span>
                  <div className="border-t border-outline-variant/30 w-full" />
                </div>

                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-on-surface">
                      Tên của bạn <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder="Ví dụ: Linh An, Nam Hoài..."
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-surface border border-outline-variant/40 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-sm outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-on-surface">
                      Email <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        placeholder="ban@email.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-surface border border-outline-variant/40 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-sm outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-on-surface">
                      Mật khẩu <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showRegPwd ? "text" : "password"}
                        required
                        minLength={6}
                        placeholder="Tối thiểu 6 ký tự..."
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full pl-10 pr-16 py-2.5 bg-surface border border-outline-variant/40 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-sm outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPwd((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 text-[11px] font-medium text-on-surface-variant hover:text-primary rounded-lg"
                      >
                        {showRegPwd ? "Ẩn" : "Hiện"}
                      </button>
                    </div>
                  </div>

                  {regError && (
                    <p className="text-xs font-medium text-error bg-error-container/60 px-3 py-2 rounded-lg">
                      {regError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={regLoading}
                    className="w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {regLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {regLoading
                        ? "Đang tạo khu vườn..."
                        : "Tạo vườn của tôi 🌱 →"}
                    </span>
                  </button>
                  <p className="text-[11px] text-center text-on-surface-variant font-medium">
                    ✨ Miễn phí hoàn toàn — không cần thẻ tín dụng
                  </p>
                </form>

                <div className="text-center pt-2 border-t border-outline-variant/20">
                  <p className="text-xs text-on-surface-variant">
                    Đã có vườn ký ức rồi?{" "}
                    <button
                      type="button"
                      onClick={() => setTab("login")}
                      className="text-primary font-semibold hover:underline"
                    >
                      Đăng nhập ngay
                    </button>
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-center text-[11px] text-on-surface-variant">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span>Mã hóa riêng tư 100% • Ký ức của bạn chỉ thuộc về bạn</span>
          </div>
        </div>
      </div>
    </div>
  );
}
