"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function RetryLatestFilms() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p role="status" className="text-sm text-on-surface-variant">
        {isPending ? "Đang tải lại phim mới…" : "Tạm thời chưa tải được phim mới."}
      </p>
      <button
        type="button"
        onClick={() => startTransition(() => router.refresh())}
        disabled={isPending}
        className="rounded-xl border border-primary/30 px-3 py-2 text-sm font-semibold text-primary hover:bg-primary-fixed/30 disabled:opacity-60"
      >
        Thử lại
      </button>
    </div>
  );
}
