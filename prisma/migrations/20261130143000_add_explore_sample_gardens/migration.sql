BEGIN;

INSERT INTO "User" ("id", "email", "displayName", "provider")
VALUES ('explore-sample-author', 'explore-samples@memory-garden.invalid', 'Vườn mẫu Memory Garden', 'sample');

INSERT INTO "Garden" ("id", "userId", "name", "isPublic")
VALUES
  ('explore-sample-garden-da-lat', 'explore-sample-author', 'Những ngày có sương', true),
  ('explore-sample-garden-da-nang', 'explore-sample-author', 'Hẹn nhau ngoài biển', true);

INSERT INTO "Plant" ("id", "gardenId", "type", "name")
VALUES
  ('explore-sample-plant-da-lat', 'explore-sample-garden-da-lat', 'LAVENDER', 'Những ngày có sương'),
  ('explore-sample-plant-da-nang', 'explore-sample-garden-da-nang', 'HUONG_DUONG', 'Hẹn nhau ngoài biển');

INSERT INTO "Memory" ("id", "plantId", "userId", "title", "story", "memoryDate", "location", "mood", "privacy", "updatedAt")
VALUES
  (
    'explore-sample-memory-da-lat', 'explore-sample-plant-da-lat', 'explore-sample-author',
    'Một sáng Đà Lạt, trời còn sương',
    'Mưa lất phất từ lúc tụi mình mở cửa sổ. Ly sữa đậu nành nóng làm mờ góc kính, còn chiếc máy ảnh phim chỉ còn đúng một tấm. Tụi mình để dành tấm cuối cho khoảnh khắc sương tan, khi hàng thông bên kia đồi vừa kịp hiện ra.',
    '2025-12-07 01:30:00', 'Đà Lạt', 'BINH_YEN', 'PUBLIC', CURRENT_TIMESTAMP
  ),
  (
    'explore-sample-memory-da-nang', 'explore-sample-plant-da-nang', 'explore-sample-author',
    'Đạp xe ra biển trước khi trời tối',
    'Chiều cuối cùng ở Đà Nẵng, tụi mình mượn xe đạp chạy ra biển. Cả hai ngồi trên bờ kè, đưa nhau nghe chung một bên tai nghe và đợi trời chuyển hồng. Lúc về, trong giỏ xe vẫn còn hai lon nước chưa mở vì mải ngắm sóng.',
    '2025-08-16 10:45:00', 'Đà Nẵng', 'VUI', 'PUBLIC', CURRENT_TIMESTAMP
  );

INSERT INTO "MemoryMedia" ("id", "memoryId", "fileUrl")
VALUES
  ('explore-sample-cover-da-lat', 'explore-sample-memory-da-lat', '/sample-gardens/da-lat.webp'),
  ('explore-sample-cover-da-nang', 'explore-sample-memory-da-nang', '/sample-gardens/da-nang.webp');

-- Give the previously seeded graduation memory a cover if it still uses the placeholder.
INSERT INTO "MemoryMedia" ("id", "memoryId", "fileUrl")
SELECT 'explore-sample-graduation-' || memory."id", memory."id", '/sample-gardens/graduation.webp'
FROM "Memory" AS memory
JOIN "User" AS author ON author."id" = memory."userId"
JOIN "Plant" AS plant ON plant."id" = memory."plantId"
WHERE author."email" = 'linh@memorygarden.vn'
  AND plant."name" = 'Mùa hè năm ấy'
  AND memory."title" = 'Tốt nghiệp cùng nhau dưới nắng tháng Sáu'
  AND memory."privacy" = 'PUBLIC'
  AND NOT EXISTS (SELECT 1 FROM "MemoryMedia" AS media WHERE media."memoryId" = memory."id");

COMMIT;
