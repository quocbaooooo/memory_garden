"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Mood, PlantType, Privacy } from "@prisma/client";
import {
  Film,
  Hourglass,
  ImagePlus,
  Loader2,
  MapPin,
  Music2,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { compressImageIfNeeded } from "@/lib/image-compress";
import { MusicPlayer } from "./MusicPlayer";
import { MOOD_META, PLANT_META, PRIVACY_META, formatViDate } from "./labels";

interface PlantOption {
  id: string;
  name: string;
  type: PlantType;
  gardenName: string;
}

interface UploadedMedia {
  fileUrl: string;
  fileType: "image" | "video";
}

interface SpotifyTrackResult {
  spotifyId: string;
  title: string;
  artist: string;
  coverUrl: string | null;
}

interface FilmResult {
  filmId: string;
  title: string;
  posterUrl: string | null;
  year: number | null;
  overview?: string;
  originalTitle?: string;
}

interface CreateMemoryPrefill {
  title?: string;
  film?: FilmResult;
  song?: SpotifyTrackResult;
  youtubeUrl?: string;
}

export function CreateMemoryForm({
  plants,
  initialPrefill,
}: {
  plants: PlantOption[];
  initialPrefill?: CreateMemoryPrefill;
}) {
  const router = useRouter();

  const [plantId, setPlantId] = useState(plants[0]?.id ?? "");
  const [title, setTitle] = useState(initialPrefill?.title ?? "");
  const [story, setStory] = useState(
    initialPrefill?.youtubeUrl
      ? `Link YouTube kỷ niệm: ${initialPrefill.youtubeUrl}\n\n`
      : ""
  );
  const [memoryDate, setMemoryDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [location, setLocation] = useState("");
  const [mood, setMood] = useState<Mood>("VUI");
  const [privacy, setPrivacy] = useState<Privacy>("PRIVATE");
  const [sealCapsule, setSealCapsule] = useState(false);
  const [unlockDate, setUnlockDate] = useState(() => {
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    return nextMonth.toISOString().slice(0, 10);
  });
  const [peopleInput, setPeopleInput] = useState("");

  // Media upload state
  const [media, setMedia] = useState<UploadedMedia[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState("");

  // Spotify search state
  const [spotifyQuery, setSpotifyQuery] = useState("");
  const [spotifyLink, setSpotifyLink] = useState("");
  const [spotifyMode, setSpotifyMode] = useState<"link" | "search">("link");
  const [spotifyResults, setSpotifyResults] = useState<SpotifyTrackResult[]>([]);
  const [selectedSongs, setSelectedSongs] = useState<SpotifyTrackResult[]>(
    initialPrefill?.song ? [initialPrefill.song] : []
  );
  const [spotifyLoading, setSpotifyLoading] = useState(false);
  const [spotifyError, setSpotifyError] = useState("");

  // Film search state
  const [filmQuery, setFilmQuery] = useState("");
  const [filmResults, setFilmResults] = useState<FilmResult[]>([]);
  const [selectedFilms, setSelectedFilms] = useState<FilmResult[]>(
    initialPrefill?.film ? [initialPrefill.film] : []
  );
  const [filmLoading, setFilmLoading] = useState(false);
  const [filmError, setFilmError] = useState("");
  const [filmList, setFilmList] = useState<{ query: string; page: number; totalPages: number } | null>(null);
  const filmRequest = useRef<AbortController | null>(null);
  const filmSearchTimer = useRef<number | undefined>(undefined);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Soil Vitality % gauge based on completed sections
  const vitalityPercent = Math.min(
    100,
    25 +
      (media.length > 0 ? 25 : 0) +
      (title.trim() && story.trim() ? 25 : 0) +
      (selectedSongs.length > 0 || selectedFilms.length > 0 ? 25 : 0)
  );

  const selectedPlant = plants.find((p) => p.id === plantId);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    if (media.length + files.length > 10) {
      setMediaError("Mỗi ký ức chỉ được tải lên tối đa 10 ảnh/video.");
      return;
    }

    setUploadingMedia(true);
    setMediaError("");

    try {
      const signRes = await fetch("/api/cloudinary/sign", { method: "POST" });
      const signData = (await signRes.json()) as {
        cloudName?: string;
        apiKey?: string;
        timestamp?: number;
        folder?: string;
        signature?: string;
        error?: string;
      };

      if (
        !signRes.ok ||
        !signData.cloudName ||
        !signData.apiKey ||
        !signData.signature
      ) {
        throw new Error(
          signData.error ?? "Chưa cấu hình Cloudinary trong .env."
        );
      }

      const uploaded: UploadedMedia[] = [];
      for (const rawFile of files) {
        const processedFile = await compressImageIfNeeded(rawFile);
        const isVideo = processedFile.type.startsWith("video/");
        const formData = new FormData();
        formData.append("file", processedFile);
        formData.append("api_key", signData.apiKey);
        formData.append("timestamp", String(signData.timestamp));
        formData.append("signature", signData.signature);
        formData.append("folder", signData.folder ?? "memory-garden");

        const resourceType = isVideo ? "video" : "image";
        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${signData.cloudName}/${resourceType}/upload`,
          { method: "POST", body: formData }
        );
        const uploadJson = (await uploadRes.json()) as {
          secure_url?: string;
          error?: { message?: string };
        };

        if (!uploadRes.ok || !uploadJson.secure_url) {
          throw new Error(
            uploadJson.error?.message ?? "Tải ảnh lên Cloudinary thất bại."
          );
        }

        uploaded.push({
          fileUrl: uploadJson.secure_url,
          fileType: isVideo ? "video" : "image",
        });
      }

      setMedia((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : "Không thể tải tệp lên."
      );
    } finally {
      setUploadingMedia(false);
      e.target.value = "";
    }
  }

  async function handleSpotifySearch() {
    const input = (spotifyMode === "link" ? spotifyLink : spotifyQuery).trim();
    if (!input || spotifyLoading) return;
    setSpotifyLoading(true);
    setSpotifyError("");
    setSpotifyResults([]);
    try {
      const path = spotifyMode === "link" ? "/api/spotify/oembed?url=" : "/api/spotify/search?q=";
      const res = await fetch(path + encodeURIComponent(input));
      const data = (await res.json()) as {
        tracks?: SpotifyTrackResult[];
        track?: SpotifyTrackResult;
        error?: string;
      };
      if (!res.ok) {
        setSpotifyError(data.error ?? "Không thể tìm bài hát.");
      } else if (data.track) {
        setSpotifyResults([data.track]);
      } else if (data.tracks?.length) {
        setSpotifyResults(data.tracks);
      } else {
        setSpotifyError("Không tìm thấy bài hát phù hợp.");
      }
    } catch {
      setSpotifyError("Lỗi kết nối khi tìm nhạc Spotify.");
    } finally {
      setSpotifyLoading(false);
    }
  }

  const handleFilmSearch = useCallback(async (query: string, page = 1) => {
    window.clearTimeout(filmSearchTimer.current);
    filmRequest.current?.abort();
    const request = new AbortController();
    filmRequest.current = request;
    setFilmLoading(true);
    setFilmError("");
    try {
      const params = new URLSearchParams({ q: query, browse: "latest", page: String(page) });
      const res = await fetch(`/api/nguonc/search?${params}`, { signal: request.signal });
      const data = (await res.json()) as {
        films?: FilmResult[];
        totalPages?: number;
        error?: string;
      };
      if (request.signal.aborted) return;
      if (!res.ok) {
        setFilmError(data.error ?? "Không thể tìm phim.");
      } else {
        setFilmResults(data.films ?? []);
        setFilmList({ query, page, totalPages: data.totalPages ?? 1 });
      }
    } catch {
      if (!request.signal.aborted) setFilmError("Lỗi kết nối khi tìm phim Nguồn C.");
    } finally {
      if (filmRequest.current === request && !request.signal.aborted) setFilmLoading(false);
    }
  }, []);

  useEffect(() => () => {
    window.clearTimeout(filmSearchTimer.current);
    filmRequest.current?.abort();
  }, []);

  function updateFilmQuery(value: string) {
    setFilmQuery(value);
    window.clearTimeout(filmSearchTimer.current);
    filmRequest.current?.abort();
    setFilmResults([]);
    setFilmList(null);
    setFilmError("");
    const query = value.trim();
    setFilmLoading(query.length >= 2);
    if (query.length >= 2) {
      filmSearchTimer.current = window.setTimeout(() => void handleFilmSearch(query), 350);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");

    try {
      const people = peopleInput
        .split(",")
        .map((n) => n.trim())
        .filter(Boolean)
        .map((name) => ({ name }));

      const res = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantId,
          title,
          story,
          memoryDate,
          location,
          mood,
          privacy,
          unlockAt: sealCapsule && unlockDate
            ? new Date(`${unlockDate}T00:00:00+07:00`).toISOString()
            : null,
          media: media.map((m, idx) => ({ ...m, sortOrder: idx })),
          songs: selectedSongs,
          films: selectedFilms,
          people,
        }),
      });

      const data = (await res.json()) as {
        memory?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.memory) {
        setSubmitError(data.error ?? "Không thể lưu ký ức.");
      } else {
        router.push(`/memories/${data.memory.id}`);
        router.refresh();
      }
    } catch {
      setSubmitError("Có lỗi kết nối khi lưu ký ức.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      {/* Stepped Sprout Journey Bar + Vitality Gauge */}
      <section className="bg-surface-container-low rounded-3xl p-5 sm:p-6 shadow-[0_4px_24px_rgba(45,42,38,0.04)] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 w-full">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center text-xs font-bold shrink-0">
              1
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-primary">Bước 1</p>
              <p className="text-xs font-semibold text-on-surface truncate">
                Đất &amp; Khung hình
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-xs font-bold shrink-0">
              2
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-primary">Bước 2</p>
              <p className="text-xs font-semibold text-on-surface truncate">
                Kể chuyện &amp; Hồn
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center text-xs font-bold shrink-0">
              3
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-secondary">Bước 3</p>
              <p className="text-xs font-semibold text-on-surface truncate">
                Giai điệu &amp; Phim
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center text-xs font-bold shrink-0">
              4
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-tertiary">Bước 4</p>
              <p className="text-xs font-semibold text-on-surface truncate">
                Ươm mầm &amp; Riêng tư
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-surface-container-lowest px-4 py-2.5 rounded-2xl shadow-xs shrink-0">
          <div className="relative w-11 h-11 flex items-center justify-center">
            <svg className="w-11 h-11 -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-surface-container-high"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
              />
              <path
                className="text-primary transition-all duration-300"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="currentColor"
                strokeDasharray={`${vitalityPercent}, 100`}
                strokeLinecap="round"
                strokeWidth="3.5"
              />
            </svg>
            <span className="absolute text-[10px] text-primary font-bold">
              {vitalityPercent}%
            </span>
          </div>
          <div>
            <p className="text-[11px] text-on-surface-variant">
              Độ phì nhiêu của đất
            </p>
            <p className="text-xs font-semibold text-on-surface">
              {vitalityPercent >= 75 ? "Rất sẵn sàng gieo" : "Đang ươm mầm"}
            </p>
          </div>
        </div>
      </section>

      {/* 2-Column Creative Studio Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* 1. Media Upload */}
          <div className="bg-surface-container-low rounded-3xl p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center text-sm font-bold">
                  1
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-on-surface">
                    Đất &amp; Khung hình xưa
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Tối đa 10 ảnh/video (tự động nén ≤ 5 MB trước khi tải lên)
                  </p>
                </div>
              </div>
              <span className="text-xs px-3 py-1 rounded-full bg-primary/10 text-primary font-semibold">
                {media.length} / 10 đã chọn
              </span>
            </div>

            <label className="rounded-2xl p-6 bg-surface-container-lowest flex flex-col items-center justify-center text-center cursor-pointer hover:bg-surface transition-all shadow-inner border border-dashed border-outline-variant/50">
              <div className="w-12 h-12 rounded-full bg-secondary-container/60 text-secondary flex items-center justify-center mb-3">
                {uploadingMedia ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <ImagePlus className="w-6 h-6" />
                )}
              </div>
              <p className="font-display text-lg font-medium text-on-surface">
                {uploadingMedia
                  ? "Đang nén và tải lên Cloudinary..."
                  : "Chọn ảnh hoặc thước phim từ máy tính"}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">
                Hỗ trợ JPG, PNG, GIF, MP4 • Lưu an toàn trên Cloudinary
              </p>
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                disabled={uploadingMedia || media.length >= 10}
                onChange={handleFileSelect}
                className="hidden"
              />
            </label>

            {mediaError && <p className="text-sm text-error">{mediaError}</p>}

            {media.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {media.map((item, idx) => (
                  <div
                    key={item.fileUrl}
                    className="relative rounded-xl overflow-hidden aspect-square bg-surface-container-lowest"
                  >
                    {item.fileType === "video" ? (
                      <video
                        src={item.fileUrl}
                        className="w-full h-full object-cover"
                        muted
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.fileUrl}
                        alt={`Media ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setMedia((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-surface/90 text-error shadow-sm"
                      title="Xóa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Story & Metadata */}
          <div className="bg-surface-container-lowest rounded-3xl p-6 shadow-sm border border-outline-variant/20 flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center text-sm font-bold">
                2
              </span>
              <div>
                <h2 className="font-display text-xl font-semibold text-on-surface">
                  Kể chuyện &amp; Hồn ký ức
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Viết lại những cảm xúc chân thật nhất của ngày hôm ấy
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1.5">
                  Trồng vào cây
                </label>
                <select
                  value={plantId}
                  onChange={(e) => setPlantId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {plants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {PLANT_META[p.type].emoji} {p.name} ({p.gardenName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1.5">
                  Ngày của ký ức
                </label>
                <input
                  type="date"
                  required
                  value={memoryDate}
                  onChange={(e) => setMemoryDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1.5">
                Tiêu đề ký ức
              </label>
              <input
                type="text"
                required
                placeholder="Ví dụ: Chiều hoàng hôn ở cầu Thủ Thiêm..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1.5">
                Câu chuyện của ngày hôm ấy
              </label>
              <textarea
                required
                rows={5}
                placeholder="Kể lại chi tiết nhỏ làm bạn mỉm cười khi nhớ về..."
                value={story}
                onChange={(e) => setStory(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-surface border border-outline-variant/40 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1.5">
                  Địa điểm (tuỳ chọn)
                </label>
                <input
                  type="text"
                  placeholder="Đà Lạt, TP.HCM, Quán cà phê quen..."
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1.5 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-primary" />
                  Đi cùng ai?
                </label>
                <input
                  type="text"
                  placeholder="Minh, Thảo Vy..."
                  value={peopleInput}
                  onChange={(e) => setPeopleInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-2">
                Cảm xúc lúc đó
              </label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(MOOD_META) as Mood[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      mood === m
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
                    }`}
                  >
                    {MOOD_META[m].emoji} {MOOD_META[m].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Spotify & Nguồn C */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-surface-container-lowest rounded-3xl p-5 shadow-sm border border-outline-variant/20 flex flex-col gap-3">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Music2 className="w-4 h-4 text-primary" />
                Gắn bài hát (Spotify)
              </h2>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Cách tìm bài hát">
                {(["link", "search"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    disabled={spotifyLoading}
                    aria-pressed={spotifyMode === mode}
                    onClick={() => {
                      setSpotifyMode(mode);
                      setSpotifyError("");
                      setSpotifyResults([]);
                    }}
                    className="rounded-lg bg-surface-container-low px-2.5 py-1.5 text-xs font-medium aria-pressed:bg-primary-fixed/70 aria-pressed:text-on-primary-fixed"
                  >
                    {mode === "link" ? "Dán link Spotify" : "Tìm theo tên"}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label={spotifyMode === "link" ? "Link bài hát Spotify hoặc Spotify Embed" : "Tên bài hát hoặc ca sĩ"}
                  placeholder={spotifyMode === "link" ? "https://open.spotify.com/track/…" : "Tên bài hát, ca sĩ..."}
                  maxLength={spotifyMode === "link" ? 2048 : 200}
                  value={spotifyMode === "link" ? spotifyLink : spotifyQuery}
                  onChange={(e) => {
                    if (spotifyMode === "link") setSpotifyLink(e.target.value);
                    else setSpotifyQuery(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleSpotifySearch();
                    }
                  }}
                  className="min-w-0 flex-1 px-3 py-2 rounded-xl bg-surface border border-outline-variant/40 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={handleSpotifySearch}
                  disabled={spotifyLoading}
                  aria-label={spotifyMode === "link" ? "Tải bài hát từ link" : "Tìm bài hát"}
                  className="px-3 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold"
                >
                  {spotifyLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              {spotifyMode === "link" && (
                <p className="text-xs text-on-surface-variant">Dán link Chia sẻ hoặc URL của trình phát Embed.</p>
              )}
              {spotifyError && (
                <p role="status" className="text-xs text-error">{spotifyError}</p>
              )}
              {selectedSongs.map((s) => (
                <div
                  key={s.spotifyId}
                  className="flex items-center justify-between gap-2 bg-primary-fixed/30 rounded-xl px-3 py-1.5 text-xs"
                >
                  <span className="truncate font-medium">
                    🎵 {s.title}{s.artist ? ` — ${s.artist}` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSongs((prev) =>
                        prev.filter((item) => item.spotifyId !== s.spotifyId)
                      )
                    }
                    className="text-error font-semibold"
                  >
                    Bỏ
                  </button>
                </div>
              ))}
              {spotifyMode === "link" && spotifyResults[0] && !selectedSongs.some((song) => song.spotifyId === spotifyResults[0].spotifyId) && (
                <MusicPlayer {...spotifyResults[0]} />
              )}
              {spotifyResults.length > 0 && (
                <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto">
                  {spotifyResults.map((track) => {
                    const added = selectedSongs.some(
                      (s) => s.spotifyId === track.spotifyId
                    );
                    return (
                      <button
                        key={track.spotifyId}
                        type="button"
                        disabled={added}
                        onClick={() =>
                          setSelectedSongs((prev) => [...prev, track])
                        }
                        className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-surface-container-low text-left disabled:opacity-50"
                      >
                        {track.coverUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={track.coverUrl}
                            alt={track.title}
                            className="w-8 h-8 rounded object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate">
                            {track.title}
                          </p>
                          <p className="text-[11px] text-on-surface-variant truncate">
                            {track.artist}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-primary">
                          {added ? "Đã gắn" : "+ Gắn"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-surface-container-lowest rounded-3xl p-5 shadow-sm border border-outline-variant/20 flex flex-col gap-3">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Film className="w-4 h-4 text-secondary" />
                Gắn bộ phim (Nguồn C)
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="Tên phim"
                  placeholder="Tên phim đã xem..."
                  maxLength={200}
                  value={filmQuery}
                  onChange={(e) => updateFilmQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      if (filmQuery.trim()) void handleFilmSearch(filmQuery.trim());
                    }
                  }}
                  className="min-w-0 flex-1 px-3 py-2 rounded-xl bg-surface border border-outline-variant/40 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => void handleFilmSearch(filmQuery.trim())}
                  disabled={filmLoading || !filmQuery.trim()}
                  aria-label="Tìm phim"
                  className="px-3 py-2 rounded-xl bg-secondary text-on-secondary text-xs font-semibold"
                >
                  {filmLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <button
                type="button"
                disabled={filmLoading}
                onClick={() => void handleFilmSearch("")}
                className="self-start rounded-lg bg-secondary-container/55 px-3 py-2 text-xs font-semibold text-on-secondary-container hover:bg-secondary-container disabled:opacity-60"
              >
                Duyệt phim mới cập nhật
              </button>
              {filmError && <p role="status" className="text-xs text-error">{filmError}</p>}
              {filmLoading && <p role="status" className="text-xs text-on-surface-variant">Đang tải phim…</p>}
              {filmQuery.trim().length === 1 && !filmList && !filmLoading && (
                <p className="text-xs text-on-surface-variant">Nhập thêm ký tự để xem gợi ý phim.</p>
              )}
              {filmList && !filmLoading && (
                <p role="status" className="text-xs font-medium text-on-surface-variant">
                  {filmList.query ? `Gợi ý cho “${filmList.query}”` : "Phim mới cập nhật"}
                  {!filmResults.length && " · Không tìm thấy phim phù hợp"}
                </p>
              )}
              {selectedFilms.map((f) => (
                <div
                  key={f.filmId}
                  className="flex items-center justify-between gap-2 bg-secondary-container/50 rounded-xl px-3 py-1.5 text-xs"
                >
                  <span className="truncate font-medium">
                    🎬 {f.title} {f.year ? `(${f.year})` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedFilms((prev) =>
                        prev.filter((item) => item.filmId !== f.filmId)
                      )
                    }
                    className="text-error font-semibold"
                  >
                    Bỏ
                  </button>
                </div>
              ))}
              {filmResults.length > 0 && (
                <div key={`${filmList?.query}-${filmList?.page}`} className="flex max-h-72 flex-col gap-1.5 overflow-y-auto">
                  {filmResults.map((film) => {
                    const added = selectedFilms.some(
                      (f) => f.filmId === film.filmId
                    );
                    return (
                      <button
                        key={film.filmId}
                        type="button"
                        disabled={added}
                        onClick={() =>
                          setSelectedFilms((prev) => [...prev, film])
                        }
                        className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-surface-container-low text-left disabled:opacity-50"
                      >
                        {film.posterUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={film.posterUrl}
                            alt=""
                            className="h-16 w-11 shrink-0 rounded object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold">
                            {film.title} {film.year ? `(${film.year})` : ""}
                          </p>
                          {film.originalTitle && film.originalTitle !== film.title && (
                            <p className="text-[11px] text-on-surface-variant">{film.originalTitle}</p>
                          )}
                          {film.overview && <p className="line-clamp-2 text-[11px] text-on-surface-variant">{film.overview}</p>}
                        </div>
                        <span className="text-[11px] font-semibold text-secondary">
                          {added ? "Đã gắn" : "+ Gắn"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              {filmList && filmList.totalPages > 1 && (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <button type="button" disabled={filmLoading || filmList.page === 1} onClick={() => void handleFilmSearch(filmList.query, filmList.page - 1)} className="rounded-lg px-2 py-1.5 font-semibold text-secondary hover:bg-surface-container-low disabled:opacity-40">
                    Trang trước
                  </button>
                  <span>Trang {filmList.page}/{filmList.totalPages}</span>
                  <button type="button" disabled={filmLoading || filmList.page >= filmList.totalPages} onClick={() => void handleFilmSearch(filmList.query, filmList.page + 1)} className="rounded-lg px-2 py-1.5 font-semibold text-secondary hover:bg-surface-container-low disabled:opacity-40">
                    Trang sau
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 4. Privacy */}
          <div className="bg-surface-container-lowest rounded-3xl p-6 shadow-sm border border-outline-variant/20">
            <label className="block text-xs font-semibold text-on-surface mb-3">
              4. Quyền riêng tư khi gieo hạt
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(Object.keys(PRIVACY_META) as Privacy[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPrivacy(p)}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    privacy === p
                      ? "bg-primary-fixed/35 border-primary"
                      : "bg-surface border-outline-variant/30 hover:bg-surface-container-low"
                  }`}
                >
                  <p className="text-xs font-semibold text-on-surface">
                    {PRIVACY_META[p].label}
                  </p>
                  <p className="text-[11px] text-on-surface-variant mt-1">
                    {PRIVACY_META[p].description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* 5. Time Capsule */}
          <div className="bg-gradient-to-br from-[#fbf6ea] to-[#f2f7ec] rounded-3xl p-6 shadow-sm border border-amber-200/70 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-amber-100 text-amber-800">
                  <Hourglass className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-on-surface">
                    5. Hộp Thời Gian (Time Capsule)
                  </p>
                  <p className="text-[11px] text-on-surface-variant">
                    Niêm phong ký ức đến một ngày hẹn trong tương lai mới nở hoa.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={sealCapsule}
                onClick={() => setSealCapsule(!sealCapsule)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  sealCapsule
                    ? "bg-amber-600 text-white shadow-xs"
                    : "bg-white text-on-surface-variant border border-outline-variant/40"
                }`}
              >
                {sealCapsule ? "Đang bật niêm phong" : "Niêm phong đến ngày..."}
              </button>
            </div>

            {sealCapsule && (
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
                  Chọn ngày mở khóa
                  <input
                    type="date"
                    required
                    min={new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)}
                    value={unlockDate}
                    onChange={(e) => setUnlockDate(e.target.value)}
                    className="rounded-xl border border-amber-300/70 bg-white px-3.5 py-2 text-sm font-normal text-on-surface focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </label>
                <div className="flex flex-col justify-end gap-1.5">
                  <span className="text-xs font-semibold text-on-surface-variant">Chọn nhanh</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: "1 tháng", days: 30 },
                      { label: "6 tháng", days: 180 },
                      { label: "1 năm", days: 365 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          const target = new Date(Date.now() + preset.days * 24 * 60 * 60 * 1000);
                          setUnlockDate(target.toISOString().slice(0, 10));
                        }}
                        className="rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 border border-amber-200 hover:bg-amber-100"
                      >
                        +{preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Live Polaroid Preview (5 cols) */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 flex flex-col gap-5">
          <div className="bg-surface-container-low rounded-3xl p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-4">
              Xem trước thẻ ký ức của bạn
            </p>

            <div className="bg-surface-container-lowest rounded-2xl p-4 shadow-[0_12px_32px_rgba(45,42,38,0.08)] flex flex-col gap-3.5">
              <div className="rounded-xl overflow-hidden aspect-[4/3] bg-surface-container-low relative">
                {media[0] ? (
                  media[0].fileType === "video" ? (
                    <video
                      src={media[0].fileUrl}
                      className="w-full h-full object-cover"
                      muted
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={media[0].fileUrl}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  )
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-surface-container-low via-secondary-container/30 to-primary-fixed/30 p-6 text-center">
                    <span className="text-4xl mb-2">
                      {selectedPlant
                        ? PLANT_META[selectedPlant.type].emoji
                        : "🌱"}
                    </span>
                    <p className="font-display text-sm text-on-surface-variant">
                      Ảnh kỷ niệm sẽ hiện ở đây
                    </p>
                  </div>
                )}

                <span
                  className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold ${MOOD_META[mood].badgeClass}`}
                >
                  {MOOD_META[mood].emoji} {MOOD_META[mood].label}
                </span>
              </div>

              <div className="px-1 space-y-2">
                <div className="flex items-center justify-between text-xs text-on-surface-variant">
                  <span>{formatViDate(memoryDate)}</span>
                  {location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-primary" />
                      {location}
                    </span>
                  )}
                </div>

                <h3 className="font-display text-lg font-semibold text-on-surface">
                  {title.trim() || "Tiêu đề ký ức của bạn..."}
                </h3>
                <p className="text-sm text-on-surface-variant line-clamp-3">
                  {story.trim() ||
                    "Những dòng kể chuyện ấm áp sẽ nằm gọn tại đây để năm sau quay lại đọc..."}
                </p>

              </div>
              {(selectedSongs.length > 0 || selectedFilms.length > 0) && (
                <section aria-label="Nhạc và phim đã gắn" className="space-y-3 border-t border-outline-variant/35 pt-3">
                  {selectedSongs.map((song) => <MusicPlayer key={song.spotifyId} {...song} />)}
                  {selectedFilms.map((film) => (
                    <div key={film.filmId} className="flex items-start gap-3 rounded-2xl bg-secondary-container/35 p-3">
                      {film.posterUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={film.posterUrl} alt="" loading="lazy" width={48} height={68} className="h-[68px] w-12 shrink-0 rounded-lg object-cover" />
                      ) : (
                        <span className="flex h-[68px] w-12 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-secondary">
                          <Film aria-hidden="true" className="size-5" />
                        </span>
                      )}
                      <div className="min-w-0 text-on-surface">
                        <p className="text-xs font-medium text-secondary">Phim{film.year ? ` · ${film.year}` : ""}</p>
                        <p className="mt-0.5 break-words text-sm font-semibold">{film.title}</p>
                        {film.originalTitle && film.originalTitle !== film.title && (
                          <p className="mt-0.5 text-xs text-on-surface-variant">{film.originalTitle}</p>
                        )}
                        {film.overview && <p className="mt-1 line-clamp-2 text-xs text-on-surface-variant">{film.overview}</p>}
                      </div>
                    </div>
                  ))}
                </section>
              )}
            </div>
          </div>

          {submitError && (
            <div className="p-4 rounded-xl bg-error-container text-on-error-container text-sm font-medium">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || uploadingMedia || !plantId}
            className="w-full inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container shadow-[0_8px_24px_rgba(55,102,56,0.22)] disabled:opacity-60 transition-all"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {submitting ? "Đang gieo hạt..." : "Gieo hạt ký ức vào vườn 🌱"}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
