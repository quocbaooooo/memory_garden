CREATE INDEX "Comment_memoryId_idx" ON "Comment"("memoryId");
CREATE INDEX "DiscussionComment_createdAt_topicId_idx" ON "DiscussionComment"("createdAt", "topicId");
