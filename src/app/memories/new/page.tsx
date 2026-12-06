import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Sprout } from "lucide-react";
import { auth, ensureUserDefaultGarden } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CreateMemoryForm } from "@/components/CreateMemoryForm";

export const dynamic = "force-dynamic";

export default async function NewMemoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    title?: string;
    filmId?: string;
    filmTitle?: string;
    filmPoster?: string;
    spotifyId?: string;
    songTitle?: string;
    songArtist?: string;
    songCover?: string;
    youtubeUrl?: string;
  }>;
}) {
  const [session, query] = await Promise.all([auth(), searchParams]);
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const readGardens = () => prisma.garden.findMany({
    where: {
      OR: [{ userId }, { members: { some: { userId } } }],
    },
    select: {
      userId: true,
      name: true,
      plants: { orderBy: { createdAt: "asc" }, select: { id: true, name: true, type: true } },
    },
  });
  let gardens = await readGardens();
  if (!gardens.some((garden) => garden.userId === userId)) {
    await ensureUserDefaultGarden(userId);
    gardens = await readGardens();
  }

  const plants = gardens.flatMap((g) =>
    g.plants.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      gardenName: g.name,
    }))
  );

  const initialPrefill = {
    title: typeof query.title === "string" ? query.title : undefined,
    film:
      typeof query.filmId === "string" && typeof query.filmTitle === "string"
        ? {
            filmId: query.filmId,
            title: query.filmTitle,
            posterUrl: typeof query.filmPoster === "string" && query.filmPoster ? query.filmPoster : null,
            year: null,
          }
        : undefined,
    song:
      typeof query.spotifyId === "string" &&
      /^[A-Za-z0-9]{22}$/.test(query.spotifyId) &&
      typeof query.songTitle === "string"
        ? {
            spotifyId: query.spotifyId,
            title: query.songTitle,
            artist: typeof query.songArtist === "string" ? query.songArtist : "",
            coverUrl: typeof query.songCover === "string" && query.songCover ? query.songCover : null,
          }
        : undefined,
    youtubeUrl: typeof query.youtubeUrl === "string" ? query.youtubeUrl : undefined,
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
      <div>
        <Link
          href="/garden"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container hover:bg-surface-variant transition-colors text-on-surface-variant text-sm font-semibold shadow-xs mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại Vườn của tôi</span>
        </Link>

        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary tracking-widest uppercase mb-2 ml-3">
          <Sprout className="w-4 h-4 text-primary" />
          <span>Nghi thức ký ức</span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
          Gieo một hạt giống ký ức mới 🌱
        </h1>
        <p className="text-on-surface-variant mt-2 max-w-2xl">
          Mỗi khoảnh khắc bạn gửi gắm hôm nay sẽ nảy mầm và nở hoa rực rỡ trong
          khu vườn ngày mai. Chậm rãi và tĩnh lặng, như đất đón hạt mầm.
        </p>
      </div>

      <CreateMemoryForm plants={plants} initialPrefill={initialPrefill} />
    </div>
  );
}
