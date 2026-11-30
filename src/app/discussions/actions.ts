"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { DISCUSSION_FEED_TAG, findTopic, spotifyTopic, validTopicId } from "@/lib/discussions";
import { prisma } from "@/lib/prisma";
import { getSpotifyEmbed, SpotifyEmbedError } from "@/lib/spotify-embed";

export async function openSpotifyDiscussion(_: string, form: FormData): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) return "Hãy đăng nhập để mở thảo luận.";

  const link = form.get("link");
  if (typeof link !== "string" || !link.trim() || link.length > 2048) {
    return "Hãy dán một link bài hát Spotify hợp lệ.";
  }

  let id: string;
  try {
    id = spotifyTopic(await getSpotifyEmbed(link)).id;
  } catch (error) {
    return error instanceof SpotifyEmbedError ? error.message : "Không thể kết nối với Spotify. Hãy thử lại sau.";
  }
  redirect(`/discussions/${id}`);
}

type CommentState = { error: string; revision: number };

export async function postDiscussionComment(topicId: string, state: CommentState, form: FormData): Promise<CommentState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ...state, error: "Hãy đăng nhập để bình luận." };

  const input = form.get("content");
  const content = typeof input === "string" ? input.trim() : "";
  if (!content || content.length > 1000) {
    return { ...state, error: "Bình luận cần có từ 1 đến 1.000 ký tự." };
  }
  if (!validTopicId(topicId)) return { ...state, error: "Không tìm thấy chủ đề này." };

  try {
    const topic = await findTopic(topicId);
    if (!topic) return { ...state, error: "Chủ đề này không còn khả dụng." };

    await prisma.$transaction([
      prisma.discussionTopic.upsert({
        where: { id: topicId },
        update: { updatedAt: new Date() },
        create: {
          id: topic.id,
          title: topic.title,
          subtitle: topic.subtitle,
          imageUrl: topic.imageUrl,
          externalUrl: topic.externalUrl,
        },
      }),
      prisma.discussionComment.create({ data: { topicId, userId, content } }),
    ]);
  } catch (error) {
    console.error("Could not save discussion comment", error);
    return { ...state, error: "Bình luận chưa được lưu. Hãy thử lại sau." };
  }

  revalidatePath("/discussions");
  revalidateTag(DISCUSSION_FEED_TAG);
  revalidatePath(`/discussions/${topicId}`);
  return { error: "", revision: state.revision + 1 };
}
