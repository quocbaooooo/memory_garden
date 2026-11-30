"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Flower2, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Email hoặc mật khẩu chưa đúng. Bạn kiểm tra lại nhé.");
      } else {
        router.push("/garden");
        router.refresh();
      }
    } catch {
      setError("Có lỗi xảy ra khi đăng nhập.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl p-8 shadow-[0_12px_32px_rgba(45,42,38,0.08)] border border-outline-variant/20 flex flex-col gap-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-3">
            <Flower2 className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl font-semibold text-on-surface">
            Chào mừng bạn về vườn
          </h1>
          <p className="text-sm text-on-surface-variant mt-1.5">
            Đăng nhập để tiếp tục chăm sóc khu vườn ký ức của mình.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: "/garden" })}
            className="px-4 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container-high text-sm font-semibold text-on-surface transition-colors"
          >
            Google
          </button>
          <button
            type="button"
            onClick={() => signIn("facebook", { callbackUrl: "/garden" })}
            className="px-4 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container-high text-sm font-semibold text-on-surface transition-colors"
          >
            Facebook
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-on-surface-variant">
          <div className="h-px flex-1 bg-outline-variant/40" />
          <span>hoặc dùng email</span>
          <div className="h-px flex-1 bg-outline-variant/40" />
        </div>

        <form onSubmit={handleEmailLogin} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              placeholder="ban@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1.5">
              Mật khẩu
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-error bg-error-container/60 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? "Đang đăng nhập..." : "Đăng nhập"}</span>
          </button>
        </form>

        <p className="text-center text-sm text-on-surface-variant">
          Chưa có khu vườn riêng?{" "}
          <Link
            href="/register"
            className="font-semibold text-primary hover:underline"
          >
            Tạo tài khoản ngay
          </Link>
        </p>
      </div>
    </div>
  );
}
