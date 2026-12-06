export function isMemoryLocked(
  unlockAt?: Date | string | null,
  now = new Date()
): boolean {
  if (!unlockAt) return false;
  const target = typeof unlockAt === "string" ? new Date(unlockAt) : unlockAt;
  return Number.isFinite(target.getTime()) && target.getTime() > now.getTime();
}

export function getCountdownParts(unlockAt: Date | string, now = new Date()) {
  const target = typeof unlockAt === "string" ? new Date(unlockAt) : unlockAt;
  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { diffMs, days, hours, minutes, seconds };
}

export function formatCapsuleCountdown(unlockAt: Date | string, now = new Date()): string {
  const { diffMs, days, hours, minutes } = getCountdownParts(unlockAt, now);
  if (diffMs <= 0) return "Đã đến giờ mở khóa";
  if (days > 0) return `Còn ${days} ngày ${hours} giờ`;
  if (hours > 0) return `Còn ${hours} giờ ${minutes} phút`;
  return `Còn ${Math.max(1, minutes)} phút`;
}

export function formatUnlockDate(unlockAt: Date | string): string {
  const target = typeof unlockAt === "string" ? new Date(unlockAt) : unlockAt;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(target);
}
