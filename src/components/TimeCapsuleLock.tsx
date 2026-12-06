"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Hourglass, Lock, Sparkles } from "lucide-react";
import { formatUnlockDate, getCountdownParts } from "@/lib/time-capsule";

interface TimeCapsuleLockProps {
  title: string;
  unlockAt: string;
  plantName: string;
  plantEmoji: string;
  authorName: string;
}

export function TimeCapsuleLock({
  title,
  unlockAt,
  plantName,
  plantEmoji,
  authorName,
}: TimeCapsuleLockProps) {
  const router = useRouter();
  const [parts, setParts] = useState(() => getCountdownParts(unlockAt));

  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = getCountdownParts(unlockAt);
      setParts(next);
      if (next.diffMs <= 0) {
        window.clearInterval(timer);
        router.refresh();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [unlockAt, router]);

  const boxes = [
    { value: parts.days, label: "Ngày" },
    { value: parts.hours, label: "Giờ" },
    { value: parts.minutes, label: "Phút" },
    { value: parts.seconds, label: "Giây" },
  ];

  return (
    <section className="relative overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-br from-[#fbf5e7] via-[#f7f2e8] to-[#eaf2e4] p-6 text-center shadow-sm sm:p-10">
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-semibold text-amber-900">
          <Lock className="size-3.5" /> Hộp Thời Gian đang niêm phong
        </span>

        <div className="relative grid size-24 place-items-center rounded-full bg-white/90 text-5xl shadow-md ring-4 ring-amber-100">
          <span>🌱</span>
          <span
            aria-hidden="true"
            className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full bg-amber-500 text-white shadow-sm"
          >
            <Hourglass className="size-4" />
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-semibold text-on-surface sm:text-4xl">
            {title}
          </h1>
          <p className="text-sm text-on-surface-variant">
            Gieo bởi <strong>{authorName}</strong> · {plantEmoji} {plantName}
          </p>
        </div>

        <p className="max-w-md text-sm leading-relaxed text-on-surface-variant">
          Hạt giống này đang được ủ mầm dưới lớp đất ấm. Nội dung câu chuyện,
          hình ảnh và giai điệu sẽ tự động nở hoa vào ngày{" "}
          <strong className="text-primary">{formatUnlockDate(unlockAt)}</strong>.
        </p>

        <div className="mt-2 grid w-full max-w-md grid-cols-4 gap-2.5 sm:gap-3">
          {boxes.map((box) => (
            <div
              key={box.label}
              className="rounded-2xl border border-amber-200/70 bg-white/95 px-2 py-3 shadow-2xs"
            >
              <p className="font-display text-2xl font-bold tabular-nums text-primary sm:text-3xl">
                {String(box.value).padStart(2, "0")}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                {box.label}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
          <Sparkles className="size-3.5" /> Hãy quay lại vào đúng ngày hẹn để mở hộp ký ức nhé!
        </p>
      </div>
    </section>
  );
}
