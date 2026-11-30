import type { Mood, PlantType, Privacy } from "@prisma/client";

export const MOOD_META: Record<
  Mood,
  { label: string; emoji: string; badgeClass: string }
> = {
  VUI: {
    label: "Vui vẻ",
    emoji: "☀️",
    badgeClass: "bg-secondary-container text-on-secondary-container",
  },
  NHO: {
    label: "Hoài niệm",
    emoji: "🍂",
    badgeClass: "bg-tertiary-fixed text-on-tertiary-fixed",
  },
  BINH_YEN: {
    label: "Bình yên",
    emoji: "🌿",
    badgeClass: "bg-primary-fixed/70 text-on-primary-fixed",
  },
  TU_HAO: {
    label: "Tự hào",
    emoji: "🌻",
    badgeClass: "bg-secondary-fixed text-on-secondary-fixed",
  },
  BUON_NHE: {
    label: "Buồn nhẹ",
    emoji: "🌧️",
    badgeClass: "bg-surface-container-high text-on-surface-variant",
  },
};

export const PRIVACY_META: Record<
  Privacy,
  { label: string; description: string }
> = {
  PRIVATE: {
    label: "Chỉ mình tôi",
    description: "Chỉ bạn mới có thể xem ký ức này.",
  },
  FRIENDS: {
    label: "Bạn bè chung vườn",
    description: "Bạn và thành viên được mời vào vườn có thể xem.",
  },
  PUBLIC: {
    label: "Công khai",
    description: "Hiển thị tại trang Khám phá cho mọi người cùng xem.",
  },
};

export const PLANT_META: Record<
  PlantType,
  { label: string; emoji: string; accentClass: string; desc: string }
> = {
  HUONG_DUONG: {
    label: "Hướng dương",
    emoji: "🌻",
    accentClass: "bg-secondary-container/60 text-on-secondary-container",
    desc: "Rực rỡ, ấm áp và đầy năng lượng tích cực",
  },
  XUONG_RONG: {
    label: "Xương rồng",
    emoji: "🌵",
    accentClass: "bg-primary-fixed/60 text-on-primary-fixed",
    desc: "Bền bỉ vượt qua những ngày nhiều thử thách",
  },
  LAVENDER: {
    label: "Lavender",
    emoji: "🪻",
    accentClass: "bg-tertiary-fixed/80 text-on-tertiary-fixed",
    desc: "Dịu dàng, hoài niệm và bình yên sâu lắng",
  },
};

export function formatViDate(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}
