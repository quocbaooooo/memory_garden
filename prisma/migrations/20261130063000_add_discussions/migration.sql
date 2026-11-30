CREATE TABLE "DiscussionTopic" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "imageUrl" TEXT,
    "externalUrl" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DiscussionTopic_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DiscussionComment" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DiscussionComment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DiscussionTopic_updatedAt_idx" ON "DiscussionTopic"("updatedAt");
CREATE INDEX "DiscussionComment_topicId_createdAt_id_idx" ON "DiscussionComment"("topicId", "createdAt", "id");
CREATE INDEX "DiscussionComment_userId_idx" ON "DiscussionComment"("userId");

ALTER TABLE "DiscussionComment" ADD CONSTRAINT "DiscussionComment_topicId_fkey"
    FOREIGN KEY ("topicId") REFERENCES "DiscussionTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DiscussionComment" ADD CONSTRAINT "DiscussionComment_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
