"use client";

import { useActionState, useState } from "react";
import { Link2, Send } from "lucide-react";
import { openSpotifyDiscussion, postDiscussionComment } from "@/app/discussions/actions";

export function OpenSpotifyDiscussion() {
  const [error, action, pending] = useActionState(openSpotifyDiscussion, "");
  const [link, setLink] = useState("");

  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="discussion-spotify" className="text-sm font-semibold">Thảo luận về một bài hát Spotify</label>
      <div className="flex flex-wrap gap-2">
        <input id="discussion-spotify" name="link" type="url" required maxLength={2048}
          value={link} onChange={(event) => setLink(event.target.value)}
          placeholder="Dán link bài hát Spotify"
          className="min-w-0 flex-1 basis-48 rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-3 py-2 text-sm" />
        <button disabled={pending} className="inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-on-primary disabled:opacity-60">
          <Link2 aria-hidden="true" className="size-4" />
          {pending ? "Đang mở…" : "Mở thảo luận"}
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </form>
  );
}

export function DiscussionCommentForm({ topicId }: { topicId: string }) {
  const [state, action, pending] = useActionState(postDiscussionComment.bind(null, topicId), { error: "", revision: 0 });
  const [draft, setDraft] = useState({ revision: 0, content: "" });
  const content = draft.revision === state.revision ? draft.content : "";

  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="discussion-comment" className="text-sm font-semibold">Viết bình luận công khai</label>
      <textarea id="discussion-comment" name="content" rows={4} maxLength={1000} required
        value={content} onChange={(event) => setDraft({ revision: state.revision, content: event.target.value })}
        disabled={pending} placeholder="Bạn nghĩ gì về chủ đề này?"
        className="w-full rounded-xl border border-outline-variant/50 bg-surface px-4 py-3 text-sm" />
      {state.error && <p role="alert" className="text-sm text-error">{state.error}</p>}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-on-surface-variant">{content.length}/1.000</span>
        <button disabled={pending || !content.trim()} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary disabled:opacity-50">
          <Send aria-hidden="true" className="size-4" />
          {pending ? "Đang gửi…" : "Gửi bình luận"}
        </button>
      </div>
    </form>
  );
}
