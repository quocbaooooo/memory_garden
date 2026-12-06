"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Film,
  Link2,
  Loader2,
  Music2,
  Play,
  Search,
  Sparkles,
  Sprout,
  X,
} from "lucide-react";
import {
  THREAD_MOODS,
  buildMemoryPrefillHref,
  type ThreadMoodKey,
} from "@/lib/discussion-threads";

export interface SelectedDiscussionMedia {
  mediaType: "SONG" | "FILM" | "YOUTUBE";
  mediaRefId: string;
  mediaTitle: string;
  mediaSubtitle: string | null;
  mediaImageUrl: string | null;
  mediaExternalUrl: string;
  mediaPreviewUrl: string | null;
}

interface CreateDiscussionWizardProps {
  creatorName: string;
  hotSongs: SelectedDiscussionMedia[];
  hotFilms: SelectedDiscussionMedia[];
  onClose?: () => void;
}

const PROMPT_CHIPS = [
  "Khoảnh khắc nào trong này giống bạn nhất?",
  "Bạn nghe/xem nó lần đầu với ai?",
  "Nếu tặng bài/phim này cho một người, bạn tặng ai?",
];

function buildSuggestedTitle(media: SelectedDiscussionMedia) {
  if (media.mediaType === "FILM") {
    return `Xem "${media.mediaTitle}" mà nhớ một khoảng trời cũ`;
  }
  if (media.mediaType === "YOUTUBE") {
    return `Đoạn video này làm mình nhớ mãi — "${media.mediaTitle}"`;
  }
  return `Bài "${media.mediaTitle}" nghe là nhớ kỷ niệm cũ`;
}

export function CreateDiscussionWizard({
  creatorName,
  hotSongs,
  hotFilms,
  onClose,
}: CreateDiscussionWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 state
  const [mediaTab, setMediaTab] = useState<"SONG" | "FILM" | "YOUTUBE">("SONG");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SelectedDiscussionMedia[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [linkInput, setLinkInput] = useState("");
  const [resolvingLink, setResolvingLink] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [linkPreview, setLinkPreview] = useState<SelectedDiscussionMedia | null>(
    null
  );

  const [selectedMedia, setSelectedMedia] =
    useState<SelectedDiscussionMedia | null>(null);

  // Step 2 state
  const [title, setTitle] = useState("");
  const [story, setStory] = useState("");
  const [mood, setMood] = useState<ThreadMoodKey>("VUI_VE");
  const [visibility, setVisibility] = useState<"SHARED_GARDEN" | "PUBLIC">(
    "SHARED_GARDEN"
  );

  // Step 3 & Success state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdThreadId, setCreatedThreadId] = useState<string | null>(null);

  // Debounced search for SONG / FILM tabs
  useEffect(() => {
    if (mediaTab === "YOUTUBE") return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearchError("");
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError("");
      try {
        const res = await fetch(
          `/api/discussions/media-search?type=${mediaTab}&q=${encodeURIComponent(
            trimmed
          )}`
        );
        const data = (await res.json()) as {
          items?: SelectedDiscussionMedia[];
          error?: string;
        };
        if (!res.ok) {
          setSearchError(data.error ?? "Không tìm thấy kết quả.");
          setSearchResults([]);
        } else {
          setSearchResults(data.items ?? []);
        }
      } catch {
        setSearchError("Lỗi kết nối khi tìm kiếm. Bạn có thể dán link ở dưới nhé!");
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery, mediaTab]);

  async function handleResolveLink() {
    if (!linkInput.trim()) return;
    setResolvingLink(true);
    setLinkError("");
    setLinkPreview(null);
    try {
      const res = await fetch("/api/discussions/resolve-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: linkInput.trim() }),
      });
      const data = (await res.json()) as {
        item?: SelectedDiscussionMedia;
        error?: string;
      };
      if (!res.ok || !data.item) {
        setLinkError(
          data.error ?? "Không lấy được thông tin, kiểm tra lại link nhé"
        );
      } else {
        setLinkPreview(data.item);
      }
    } catch {
      setLinkError("Không lấy được thông tin, kiểm tra lại link nhé");
    } finally {
      setResolvingLink(false);
    }
  }

  function handleSelectContent(item: SelectedDiscussionMedia) {
    setSelectedMedia(item);
    if (!title.trim()) {
      setTitle(buildSuggestedTitle(item));
    }
    setStep(2);
  }

  function insertPrompt(prompt: string) {
    setStory((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${trimmed}\n\n${prompt} ` : `${prompt} `;
    });
  }

  async function handlePublish() {
    if (!selectedMedia) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/discussions/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...selectedMedia,
          title: title.trim(),
          story: story.trim(),
          mood,
          visibility,
        }),
      });
      const data = (await res.json()) as {
        thread?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.thread) {
        setSubmitError(data.error ?? "Không thể đăng chủ đề.");
      } else {
        setCreatedThreadId(data.thread.id);
        router.refresh();
      }
    } catch {
      setSubmitError("Có lỗi kết nối khi đăng chủ đề.");
    } finally {
      setSubmitting(false);
    }
  }

  const hotSuggestions =
    mediaTab === "SONG" ? hotSongs.slice(0, 4) : hotFilms.slice(0, 4);

  const storyLength = story.trim().length;
  const canContinueStep2 = title.trim().length > 0 && storyLength >= 20;

  // Success Screen
  if (createdThreadId && selectedMedia) {
    return (
      <div className="bg-[#FFF8E7] rounded-[20px] p-6 sm:p-10 text-center flex flex-col items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-[#5B8C5A]/15 text-[#5B8C5A] flex items-center justify-center text-3xl">
          🌸
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2D2A26]">
          Chủ đề của bạn đã nở hoa 🌸
        </h2>
        <p className="text-sm text-[#7A736A] max-w-md">
          Cảm ơn bạn đã gieo một câu chuyện thật ấm áp quanh{" "}
          <strong className="text-[#2D2A26]">{selectedMedia.mediaTitle}</strong>
          . Mọi người có thể vào chia sẻ cùng bạn ngay bây giờ!
        </p>

        <div className="flex flex-col sm:flex-row gap-3 pt-2 w-full sm:w-auto">
          <Link
            href={`/discussions/thread/${createdThreadId}`}
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[20px] bg-[#5B8C5A] text-white text-sm font-semibold hover:bg-[#4c794b] shadow-sm transition-colors"
          >
            Xem chủ đề vừa tạo
          </Link>
          <Link
            href={buildMemoryPrefillHref(selectedMedia)}
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[20px] bg-white text-[#2D2A26] border border-[#7A736A]/20 text-sm font-semibold hover:bg-[#FDF6EC] transition-colors"
          >
            <Sprout className="w-4 h-4 text-[#5B8C5A]" />
            Gieo thêm một ký ức với nội dung này
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FFF8E7] rounded-[20px] p-5 sm:p-8 flex flex-col gap-6 text-[#2D2A26]">
      {/* Header + Close */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#5B8C5A] uppercase tracking-wider">
            Mở chủ đề cảm xúc
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2D2A26] mt-0.5">
            Tạo chủ đề thảo luận
          </h2>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-full bg-white/80 hover:bg-white text-[#7A736A] hover:text-[#2D2A26] shadow-xs transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Top 3-Step Progress Bar */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 bg-[#FDF6EC] p-3 rounded-[20px] shadow-[0_4px_16px_rgba(45,42,38,0.04)]">
        {[
          { num: 1, label: "Chọn nội dung" },
          { num: 2, label: "Viết chủ đề" },
          { num: 3, label: "Xem trước & đăng" },
        ].map((item) => {
          const isActive = step === item.num;
          const isDone = step > item.num;
          return (
            <div key={item.num} className="flex items-center gap-2">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                  isActive || isDone
                    ? "bg-[#5B8C5A] text-white"
                    : "bg-white text-[#7A736A]"
                }`}
              >
                {isDone ? <Check className="w-3.5 h-3.5" /> : item.num}
              </div>
              <span
                className={`text-xs sm:text-sm font-semibold truncate ${
                  isActive ? "text-[#2D2A26]" : "text-[#7A736A]"
                }`}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* STEP 1: Choose Content */}
      {step === 1 && (
        <div className="flex flex-col gap-5">
          {/* 3 Tabs */}
          <div className="grid grid-cols-3 gap-2 bg-[#FDF6EC] p-1.5 rounded-[20px]">
            {[
              { key: "SONG" as const, label: "🎵 Bài hát" },
              { key: "FILM" as const, label: "🎬 Phim" },
              { key: "YOUTUBE" as const, label: "▶️ Link YouTube" },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setMediaTab(t.key);
                  setSearchError("");
                  setLinkError("");
                }}
                className={`py-2.5 px-3 rounded-[16px] text-xs sm:text-sm font-semibold transition-all ${
                  mediaTab === t.key
                    ? "bg-[#5B8C5A] text-white shadow-sm"
                    : "text-[#7A736A] hover:text-[#2D2A26]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {mediaTab !== "YOUTUBE" ? (
            <>
              {/* Large Search Input */}
              <div className="relative">
                <Search className="w-5 h-5 text-[#5B8C5A] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên bài hát, phim hoặc nghệ sĩ..."
                  className="w-full pl-12 pr-10 py-3.5 rounded-[20px] bg-white text-sm text-[#2D2A26] placeholder:text-[#7A736A] shadow-[0_4px_20px_rgba(45,42,38,0.05)] focus:outline-none focus:ring-2 focus:ring-[#5B8C5A]"
                />
                {searching && (
                  <Loader2 className="w-4 h-4 animate-spin text-[#5B8C5A] absolute right-4 top-1/2 -translate-y-1/2" />
                )}
              </div>

              {searchError && (
                <p className="text-xs font-medium text-error">{searchError}</p>
              )}

              {/* Search Results */}
              {searchQuery.trim() ? (
                <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                  {!searching && searchResults.length === 0 && !searchError && (
                    <p className="text-sm text-[#7A736A] text-center py-4">
                      Không tìm thấy kết quả phù hợp. Bạn có thể dán link ở bên
                      dưới nhé!
                    </p>
                  )}
                  {searchResults.map((item) => (
                    <div
                      key={item.mediaRefId}
                      className="flex items-center gap-3 p-3 rounded-[20px] bg-white shadow-[0_4px_14px_rgba(45,42,38,0.04)]"
                    >
                      {item.mediaImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.mediaImageUrl}
                          alt={item.mediaTitle}
                          className="w-12 h-12 rounded-xl object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-[#FDF6EC] flex items-center justify-center text-[#5B8C5A] shrink-0">
                          {mediaTab === "FILM" ? (
                            <Film className="w-5 h-5" />
                          ) : (
                            <Music2 className="w-5 h-5" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#2D2A26] truncate">
                          {item.mediaTitle}
                        </p>
                        {item.mediaSubtitle && (
                          <p className="text-xs text-[#7A736A] truncate">
                            {item.mediaSubtitle}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectContent(item)}
                        className="px-4 py-2 rounded-full bg-[#5B8C5A] text-white text-xs font-semibold hover:bg-[#4c794b] shrink-0"
                      >
                        Chọn
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                /* 4 Hot Suggestions */
                <div className="flex flex-col gap-2.5">
                  <p className="text-xs font-semibold text-[#7A736A] uppercase tracking-wider">
                    Đang được bàn luận nhiều
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {hotSuggestions.map((item) => (
                      <div
                        key={item.mediaRefId}
                        className="flex items-center gap-3 p-3 rounded-[20px] bg-white shadow-[0_4px_14px_rgba(45,42,38,0.04)]"
                      >
                        {item.mediaImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.mediaImageUrl}
                            alt={item.mediaTitle}
                            className="w-11 h-11 rounded-xl object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-[#FDF6EC] flex items-center justify-center text-[#5B8C5A] shrink-0">
                            {mediaTab === "FILM" ? (
                              <Film className="w-5 h-5" />
                            ) : (
                              <Music2 className="w-5 h-5" />
                            )}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#2D2A26] truncate">
                            {item.mediaTitle}
                          </p>
                          {item.mediaSubtitle && (
                            <p className="text-[11px] text-[#7A736A] truncate">
                              {item.mediaSubtitle}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectContent(item)}
                          className="px-3.5 py-1.5 rounded-full bg-[#5B8C5A]/15 text-[#5B8C5A] hover:bg-[#5B8C5A] hover:text-white text-xs font-semibold transition-colors shrink-0"
                        >
                          Chọn
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Always-available link fallback */}
              <div className="pt-2 border-t border-[#7A736A]/15 flex items-center justify-between gap-2 text-xs text-[#7A736A]">
                <span>Không tìm thấy nội dung bạn muốn?</span>
                <button
                  type="button"
                  onClick={() => setMediaTab("YOUTUBE")}
                  className="font-semibold text-[#5B8C5A] hover:underline inline-flex items-center gap-1"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Dán link YouTube hoặc Spotify
                </button>
              </div>
            </>
          ) : (
            /* Tab Link YouTube / Spotify fallback */
            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="url"
                  value={linkInput}
                  onChange={(e) => {
                    setLinkInput(e.target.value);
                    setLinkError("");
                  }}
                  placeholder="Dán link YouTube hoặc Spotify vào đây..."
                  className="flex-1 px-4 py-3 rounded-[20px] bg-white text-sm text-[#2D2A26] placeholder:text-[#7A736A] shadow-[0_4px_20px_rgba(45,42,38,0.05)] focus:outline-none focus:ring-2 focus:ring-[#5B8C5A]"
                />
                <button
                  type="button"
                  onClick={handleResolveLink}
                  disabled={resolvingLink || !linkInput.trim()}
                  className="px-5 py-3 rounded-[20px] bg-[#5B8C5A] text-white text-sm font-semibold hover:bg-[#4c794b] disabled:opacity-60 inline-flex items-center justify-center gap-2 shrink-0"
                >
                  {resolvingLink ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  <span>Lấy thông tin</span>
                </button>
              </div>

              {linkError && (
                <p className="text-sm font-medium text-red-600 bg-red-50 px-4 py-2.5 rounded-2xl">
                  {linkError}
                </p>
              )}

              {linkPreview && (
                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-[20px] bg-white shadow-[0_6px_20px_rgba(45,42,38,0.06)]">
                  {linkPreview.mediaImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={linkPreview.mediaImageUrl}
                      alt={linkPreview.mediaTitle}
                      className="w-full sm:w-36 aspect-video rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-semibold text-[#5B8C5A] uppercase">
                      {linkPreview.mediaType === "YOUTUBE" ? "YouTube" : "Spotify"}
                    </span>
                    <p className="font-display text-lg font-semibold text-[#2D2A26] line-clamp-2">
                      {linkPreview.mediaTitle}
                    </p>
                    {linkPreview.mediaSubtitle && (
                      <p className="text-xs text-[#7A736A] mt-0.5">
                        {linkPreview.mediaSubtitle}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectContent(linkPreview)}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#5B8C5A] text-white text-sm font-semibold hover:bg-[#4c794b] shrink-0"
                  >
                    Dùng nội dung này →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* STEP 2: Write Topic */}
      {step === 2 && selectedMedia && (
        <div className="flex flex-col gap-5">
          {/* Selected Content Compact Card */}
          <div className="flex items-center gap-3 p-3 rounded-[20px] bg-white shadow-[0_4px_16px_rgba(45,42,38,0.05)]">
            {selectedMedia.mediaImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={selectedMedia.mediaImageUrl}
                alt={selectedMedia.mediaTitle}
                className="w-12 h-12 rounded-xl object-cover shrink-0"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#2D2A26] truncate">
                {selectedMedia.mediaTitle}
              </p>
              {selectedMedia.mediaSubtitle && (
                <p className="text-xs text-[#7A736A] truncate">
                  {selectedMedia.mediaSubtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-3.5 py-1.5 rounded-full bg-[#FDF6EC] text-xs font-semibold text-[#5B8C5A] hover:bg-[#5B8C5A]/10 shrink-0"
            >
              Đổi nội dung
            </button>
          </div>

          {/* Topic Title */}
          <div>
            <label className="block text-xs font-semibold text-[#2D2A26] mb-1.5">
              Tiêu đề chủ đề
            </label>
            <input
              type="text"
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Bài này nghe là nhớ Đà Lạt"
              className="w-full px-4 py-3 rounded-[20px] bg-white text-sm font-medium text-[#2D2A26] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#5B8C5A]"
            />
          </div>

          {/* Story / Feeling */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#2D2A26]">
                Cảm nghĩ của bạn
              </label>
              <span
                className={`text-xs font-medium ${
                  storyLength >= 20 ? "text-[#5B8C5A]" : "text-[#7A736A]"
                }`}
              >
                {storyLength}/20 ký tự tối thiểu
              </span>
            </div>
            <textarea
              rows={4}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Cảm nghĩ của bạn về bài hát / bộ phim này là gì? Nó gắn với kỷ niệm nào của bạn?"
              className="w-full px-4 py-3 rounded-[20px] bg-white text-sm leading-relaxed text-[#2D2A26] placeholder:text-[#7A736A] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#5B8C5A]"
            />
            <div className="flex flex-wrap gap-2 mt-2.5">
              {PROMPT_CHIPS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => insertPrompt(prompt)}
                  className="px-3 py-1.5 rounded-full bg-[#FDF6EC] hover:bg-[#5B8C5A]/15 text-xs text-[#2D2A26] font-medium transition-colors text-left"
                >
                  + {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Mood */}
          <div>
            <label className="block text-xs font-semibold text-[#2D2A26] mb-2">
              Cảm xúc của chủ đề
            </label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(THREAD_MOODS) as ThreadMoodKey[]).map((key) => {
                const info = THREAD_MOODS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMood(key)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all ${
                      mood === key
                        ? "bg-[#5B8C5A] text-white shadow-sm"
                        : "bg-white text-[#7A736A] hover:text-[#2D2A26]"
                    }`}
                  >
                    {info.emoji} {info.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visibility */}
          <div>
            <label className="block text-xs font-semibold text-[#2D2A26] mb-2">
              Ai có thể thấy chủ đề này?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setVisibility("SHARED_GARDEN")}
                className={`text-left p-4 rounded-[20px] border transition-all ${
                  visibility === "SHARED_GARDEN"
                    ? "bg-white border-[#5B8C5A] shadow-sm"
                    : "bg-[#FDF6EC] border-transparent hover:bg-white"
                }`}
              >
                <p className="text-sm font-semibold text-[#2D2A26]">
                  🌱 Chỉ vườn chung của tôi
                </p>
                <p className="text-xs text-[#7A736A] mt-1">
                  Chỉ bạn và bạn bè trong vườn chung xem và trò chuyện.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setVisibility("PUBLIC")}
                className={`text-left p-4 rounded-[20px] border transition-all ${
                  visibility === "PUBLIC"
                    ? "bg-white border-[#5B8C5A] shadow-sm"
                    : "bg-[#FDF6EC] border-transparent hover:bg-white"
                }`}
              >
                <p className="text-sm font-semibold text-[#2D2A26]">
                  🌍 Công khai cho mọi người
                </p>
                <p className="text-xs text-[#7A736A] mt-1">
                  Chủ đề công khai ai cũng có thể bình luận.
                </p>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold text-[#7A736A] hover:bg-white"
            >
              <ArrowLeft className="w-4 h-4" />
              Quay lại
            </button>
            <button
              type="button"
              disabled={!canContinueStep2}
              onClick={() => setStep(3)}
              className="px-6 py-3 rounded-[20px] bg-[#5B8C5A] text-white text-sm font-semibold hover:bg-[#4c794b] disabled:opacity-50 shadow-sm"
            >
              Xem trước chủ đề →
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Preview & Publish */}
      {step === 3 && selectedMedia && (
        <div className="flex flex-col gap-5">
          <p className="text-xs font-semibold text-[#7A736A] uppercase tracking-wider">
            Xem trước khi hiển thị trong danh sách thảo luận
          </p>

          <div className="rounded-[20px] bg-white p-5 shadow-[0_8px_24px_rgba(45,42,38,0.06)] flex flex-col gap-4">
            <div className="flex items-start gap-4">
              {selectedMedia.mediaImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedMedia.mediaImageUrl}
                  alt={selectedMedia.mediaTitle}
                  className="w-20 h-20 rounded-2xl object-cover shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-[#FDF6EC] flex items-center justify-center text-[#5B8C5A] shrink-0">
                  <Sparkles className="w-7 h-7" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${THREAD_MOODS[mood].badgeClass}`}
                  >
                    {THREAD_MOODS[mood].emoji} {THREAD_MOODS[mood].label}
                  </span>
                  <span className="text-[11px] text-[#7A736A]">
                    {visibility === "PUBLIC"
                      ? "🌍 Công khai"
                      : "🌱 Vườn chung của tôi"}
                  </span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#2D2A26]">
                  {title}
                </h3>
                <p className="text-xs text-[#7A736A] mt-0.5">
                  {selectedMedia.mediaTitle}
                  {selectedMedia.mediaSubtitle
                    ? ` · ${selectedMedia.mediaSubtitle}`
                    : ""}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#2D2A26] leading-relaxed whitespace-pre-line bg-[#FDF6EC] p-4 rounded-2xl">
              {story}
            </p>

            <div className="flex items-center justify-between text-xs text-[#7A736A]">
              <span>
                Mở bởi <strong className="text-[#2D2A26]">{creatorName}</strong>
              </span>
              <span>0 bình luận — hãy là người đầu tiên chia sẻ</span>
            </div>
          </div>

          {submitError && (
            <p className="text-sm font-medium text-red-600 bg-red-50 px-4 py-2.5 rounded-2xl">
              {submitError}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full sm:w-auto px-5 py-3 rounded-[20px] bg-white text-[#2D2A26] text-sm font-semibold hover:bg-[#FDF6EC]"
            >
              Quay lại sửa
            </button>
            <button
              type="button"
              onClick={handlePublish}
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-[20px] bg-[#5B8C5A] text-white text-sm font-semibold hover:bg-[#4c794b] shadow-md disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? "Đang đăng..." : "🌱 Đăng chủ đề"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
