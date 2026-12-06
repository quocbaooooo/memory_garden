import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { latestFilms, trendingSongs } from "@/lib/discussions";
import {
  CreateDiscussionWizard,
  type SelectedDiscussionMedia,
} from "@/components/CreateDiscussionWizard";

export const dynamic = "force-dynamic";

export default async function NewDiscussionPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?next=%2Fdiscussions%2Fnew");
  }

  const [songs, films] = await Promise.all([
    trendingSongs().catch(() => []),
    latestFilms("movies").catch(() => []),
  ]);

  const hotSongs: SelectedDiscussionMedia[] = (songs ?? []).slice(0, 4).map((s) => ({
    mediaType: "SONG",
    mediaRefId: s.id,
    mediaTitle: s.title,
    mediaSubtitle: s.subtitle,
    mediaImageUrl: s.imageUrl,
    mediaExternalUrl: s.externalUrl,
    mediaPreviewUrl:
      "previewUrl" in s && typeof s.previewUrl === "string" ? s.previewUrl : null,
  }));

  const hotFilms: SelectedDiscussionMedia[] = (films ?? []).slice(0, 4).map((f) => ({
    mediaType: "FILM",
    mediaRefId: f.id,
    mediaTitle: f.title,
    mediaSubtitle: f.subtitle,
    mediaImageUrl: f.imageUrl,
    mediaExternalUrl: f.externalUrl,
    mediaPreviewUrl: null,
  }));

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:px-6">
      <Link
        href="/discussions"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B8C5A] hover:underline mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Quay lại Thảo luận phim &amp; nhạc
      </Link>
      <CreateDiscussionWizard
        creatorName={session.user.name ?? "Bạn"}
        hotSongs={hotSongs}
        hotFilms={hotFilms}
      />
    </div>
  );
}
