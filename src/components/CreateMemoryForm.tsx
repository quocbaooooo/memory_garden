"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Mood, PlantType, Privacy } from "@prisma/client";
import {
  Film,
  ImagePlus,
  Loader2,
  Music2,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { compressImageIfNeeded } from "@/lib/image-compress";
import { MOOD_META, PLANT_META, PRIVACY_META } from "./labels";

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

interface TmdbFilmResult {
  tmdbId: string;
  title: string;
  posterUrl: string | null;
  year: number | null;
  overview?: string;
}

export function CreateMemoryForm({ plants }: { plants: PlantOption[] }) {
  const router = useRouter();

  const [plantId, setPlantId] = useState(plants[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [story, setStory] = useState("");
  const [memoryDate, setMemoryDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [location, setLocation] = useState("");
  const [mood, setMood] = useState<Mood>("VUI");
  const [privacy, setPrivacy] = useState<Privacy>("PRIVATE");
  const [peopleInput, setPeopleInput] = useState("");

  // Media upload state
  const [media, setMedia] = useState<UploadedMedia[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState("");

  // Spotify search state
  const [spotifyQuery, setSpotifyQuery] = useState("");
  const [spotifyResults, setSpotifyResults] = useState<SpotifyTrackResult[]>([]);
  const [selectedSongs, setSelectedSongs] = useState<SpotifyTrackResult[]>([]);
  const [spotifyLoading, setSpotifyLoading] = useState(false);
  const [spotifyError, setSpotifyError] = useState("");

  // TMDB search state
  const [tmdbQuery, setTmdbQuery] = useState("");
  const [tmdbResults, setTmdbResults] = useState<TmdbFilmResult[]>([]);
  const [selectedFilms, setSelectedFilms] = useState<TmdbFilmResult[]>([]);
  const [tmdbLoading, setTmdbLoading] = useState(false);
  const [tmdbError, setTmdbError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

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
          signData.error ?? "Chưa cấu hình Cloudinary trong .env.local."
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
    if (!spotifyQuery.trim()) return;
    setSpotifyLoading(true);
    setSpotifyError("");
    try {
      const res = await fetch(
        `/api/spotify/search?q=${encodeURIComponent(spotifyQuery.trim())}`
      );
      const data = (await res.json()) as {
        tracks?: SpotifyTrackResult[];
        error?: string;
      };
      if (!res.ok) {
        setSpotifyError(data.error ?? "Không thể tìm bài hát.");
        setSpotifyResults([]);
      } else {
        setSpotifyResults(data.tracks ?? []);
      }
    } catch {
      setSpotifyError("Lỗi kết nối khi tìm nhạc Spotify.");
    } finally {
      setSpotifyLoading(false);
    }
  }

  async function handleTmdbSearch() {
    if (!tmdbQuery.trim()) return;
    setTmdbLoading(true);
    setTmdbError("");
    try {
      const res = await fetch(
        `/api/tmdb/search?q=${encodeURIComponent(tmdbQuery.trim())}`
      );
      const data = (await res.json()) as {
        films?: TmdbFilmResult[];
        error?: string;
      };
      if (!res.ok) {
        setTmdbError(data.error ?? "Không thể tìm phim.");
        setTmdbResults([]);
      } else {
        setTmdbResults(data.films ?? []);
      }
    } catch {
      setTmdbError("Lỗi kết nối khi tìm phim TMDB.");
    } finally {
      setTmdbLoading(false);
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
      {/* Basic info card */}
      <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-sm border border-outline-variant/20 flex flex-col gap-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-on-surface mb-2">
              Trồng vào cây
            </label>
            <select
              value={plantId}
              onChange={(e) => setPlantId(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {plants.map((p) => (
                <option key={p.id} value={p.id}>
                  {PLANT_META[p.type].emoji} {p.name} ({p.gardenName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-on-surface mb-2">
              Ngày của ký ức
            </label>
            <input
              type="date"
              required
              value={memoryDate}
              onChange={(e) => setMemoryDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-on-surface mb-2">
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
          <label className="block text-sm font-semibold text-on-surface mb-2">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-on-surface mb-2">
              Địa điểm (tuỳ chọn)
            </label>
            <input
              type="text"
              placeholder="Đà Lạt, TP.HCM, Quán cà phê quen..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-on-surface mb-2 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary" />
              Đi cùng ai? (cách nhau bằng dấu phẩy)
            </label>
            <input
              type="text"
              placeholder="Minh, Thảo Vy, Nhóm bạn cấp 3..."
              value={peopleInput}
              onChange={(e) => setPeopleInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {/* Mood selector */}
        <div>
          <label className="block text-sm font-semibold text-on-surface mb-2">
            Cảm xúc lúc đó
          </label>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MOOD_META) as Mood[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMood(m)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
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

        {/* Privacy selector */}
        <div>
          <label className="block text-sm font-semibold text-on-surface mb-2">
            Quyền riêng tư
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
                <p className="text-sm font-semibold text-on-surface">
                  {PRIVACY_META[p].label}
                </p>
                <p className="text-xs text-on-surface-variant mt-1">
                  {PRIVACY_META[p].description}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Media upload */}
      <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-sm border border-outline-variant/20 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold flex items-center gap-2">
              <ImagePlus className="w-5 h-5 text-primary" />
              Ảnh & Video ({media.length}/10)
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">
              Ảnh được tự động nén trên trình duyệt trước khi lưu lên Cloudinary
              (tối đa 5 MB/tệp).
            </p>
          </div>
          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary-container text-on-secondary-container text-sm font-semibold hover:opacity-90">
            {uploadingMedia ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ImagePlus className="w-4 h-4" />
            )}
            <span>{uploadingMedia ? "Đang tải..." : "Chọn ảnh/video"}</span>
            <input
              type="file"
              accept="image/*,video/*"
              multiple
              disabled={uploadingMedia || media.length >= 10}
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        </div>

        {mediaError && <p className="text-sm text-error">{mediaError}</p>}

        {media.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {media.map((item, idx) => (
              <div
                key={item.fileUrl}
                className="relative rounded-xl overflow-hidden aspect-square bg-surface-container-low group"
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
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-surface/90 text-error shadow-sm opacity-90 hover:opacity-100"
                  title="Xóa"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Spotify & TMDB attachments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spotify */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/20 flex flex-col gap-4">
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <Music2 className="w-5 h-5 text-primary" />
            Gắn bài hát (Spotify)
          </h2>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Tìm tên bài hát, ca sĩ..."
              value={spotifyQuery}
              onChange={(e) => setSpotifyQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleSpotifySearch();
                }
              }}
              className="flex-1 px-3.5 py-2 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="button"
              onClick={handleSpotifySearch}
              disabled={spotifyLoading}
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container flex items-center gap-1.5"
            >
              {spotifyLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              Tìm
            </button>
          </div>
          {spotifyError && <p className="text-xs text-error">{spotifyError}</p>}

          {selectedSongs.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-primary">Đã chọn:</p>
              {selectedSongs.map((s) => (
                <div
                  key={s.spotifyId}
                  className="flex items-center justify-between gap-2 bg-primary-fixed/30 rounded-xl px-3 py-2"
                >
                  <span className="text-xs font-medium truncate">
                    🎵 {s.title} — {s.artist}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSongs((prev) =>
                        prev.filter((item) => item.spotifyId !== s.spotifyId)
                      )
                    }
                    className="text-xs text-error font-semibold"
                  >
                    Bỏ
                  </button>
                </div>
              ))}
            </div>
          )}

          {spotifyResults.length > 0 && (
            <div className="flex flex-col gap-2 max-h-56 overflow-y-auto">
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
                    className="flex items-center gap-3 p-2 rounded-xl hover:bg-surface-container-low text-left transition-colors disabled:opacity-50"
                  >
                    {track.coverUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={track.coverUrl}
                        alt={track.title}
                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">
                        {track.title}
                      </p>
                      <p className="text-xs text-on-surface-variant truncate">
                        {track.artist}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-primary">
                      {added ? "Đã gắn" : "+ Gắn"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* TMDB */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/20 flex flex-col gap-4">
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <Film className="w-5 h-5 text-secondary" />
            Gắn bộ phim (TMDB)
          </h2>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Tìm tên phim bạn đã xem..."
              value={tmdbQuery}
              onChange={(e) => setTmdbQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleTmdbSearch();
                }
              }}
              className="flex-1 px-3.5 py-2 rounded-xl bg-surface border border-outline-variant/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="button"
              onClick={handleTmdbSearch}
              disabled={tmdbLoading}
              className="px-4 py-2 rounded-xl bg-secondary text-on-secondary text-sm font-semibold hover:opacity-90 flex items-center gap-1.5"
            >
              {tmdbLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              Tìm
            </button>
          </div>
          {tmdbError && <p className="text-xs text-error">{tmdbError}</p>}

          {selectedFilms.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-secondary">Đã chọn:</p>
              {selectedFilms.map((f) => (
                <div
                  key={f.tmdbId}
                  className="flex items-center justify-between gap-2 bg-secondary-container/50 rounded-xl px-3 py-2"
                >
                  <span className="text-xs font-medium truncate">
                    🎬 {f.title} {f.year ? `(${f.year})` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedFilms((prev) =>
                        prev.filter((item) => item.tmdbId !== f.tmdbId)
                      )
                    }
                    className="text-xs text-error font-semibold"
                  >
                    Bỏ
                  </button>
                </div>
              ))}
            </div>
          )}

          {tmdbResults.length > 0 && (
            <div className="flex flex-col gap-2 max-h-56 overflow-y-auto">
              {tmdbResults.map((film) => {
                const added = selectedFilms.some(
                  (f) => f.tmdbId === film.tmdbId
                );
                return (
                  <button
                    key={film.tmdbId}
                    type="button"
                    disabled={added}
                    onClick={() =>
                      setSelectedFilms((prev) => [...prev, film])
                    }
                    className="flex items-center gap-3 p-2 rounded-xl hover:bg-surface-container-low text-left transition-colors disabled:opacity-50"
                  >
                    {film.posterUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={film.posterUrl}
                        alt={film.title}
                        className="w-9 h-12 rounded-lg object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">
                        {film.title} {film.year ? `(${film.year})` : ""}
                      </p>
                      {film.overview && (
                        <p className="text-xs text-on-surface-variant line-clamp-1">
                          {film.overview}
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-secondary">
                      {added ? "Đã gắn" : "+ Gắn"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {submitError && (
        <div className="p-4 rounded-xl bg-error-container text-on-error-container text-sm font-medium">
          {submitError}
        </div>
      )}

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-5 py-3 rounded-xl text-sm font-semibold text-on-surface-variant hover:bg-surface-container-low"
        >
          Quay lại
        </button>
        <button
          type="submit"
          disabled={submitting || uploadingMedia || !plantId}
          className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container shadow-md disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>{submitting ? "Đang gieo hạt..." : "Gieo hạt ký ức"}</span>
        </button>
      </div>
    </form>
  );
}
