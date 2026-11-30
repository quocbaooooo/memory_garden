import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("MemoryGarden2026!", 10);

  const demoUser = await prisma.user.upsert({
    where: { email: "linh@memorygarden.vn" },
    update: {},
    create: {
      email: "linh@memorygarden.vn",
      passwordHash,
      displayName: "Thảo Linh",
      provider: "email",
    },
  });

  const friendUser = await prisma.user.upsert({
    where: { email: "minh@memorygarden.vn" },
    update: {},
    create: {
      email: "minh@memorygarden.vn",
      passwordHash,
      displayName: "Nhật Minh",
      provider: "email",
    },
  });

  let garden = await prisma.garden.findFirst({
    where: { userId: demoUser.id },
  });

  if (!garden) {
    garden = await prisma.garden.create({
      data: {
        userId: demoUser.id,
        name: "Khu vườn tuổi 20",
        theme: "default",
        isPublic: true,
        members: {
          create: {
            userId: friendUser.id,
            role: "member",
          },
        },
      },
    });
  }

  const existingPlants = await prisma.plant.findMany({
    where: { gardenId: garden.id },
  });

  if (existingPlants.length === 0) {
    const sunflower = await prisma.plant.create({
      data: {
        gardenId: garden.id,
        type: "HUONG_DUONG",
        name: "Mùa hè năm ấy",
      },
    });

    const lavender = await prisma.plant.create({
      data: {
        gardenId: garden.id,
        type: "LAVENDER",
        name: "Những chiều Đà Lạt",
      },
    });

    const cactus = await prisma.plant.create({
      data: {
        gardenId: garden.id,
        type: "XUONG_RONG",
        name: "Vượt qua deadline",
      },
    });

    const now = new Date();
    const oneYearAgo = new Date(now);
    oneYearAgo.setFullYear(now.getFullYear() - 1);

    await prisma.memory.create({
      data: {
        plantId: sunflower.id,
        userId: demoUser.id,
        title: "Tốt nghiệp cùng nhau dưới nắng tháng Sáu",
        story:
          "Buổi sáng hôm đó sân trường rực nắng, cả nhóm ôm bó hoa hướng dương chạy khắp giảng đường chụp ảnh. Tụi mình hứa dù sau này mỗi đứa một nơi vẫn sẽ giữ khu vườn kỷ niệm này thật xanh.",
        memoryDate: oneYearAgo,
        location: "TP. Hồ Chí Minh",
        mood: "TU_HAO",
        privacy: "PUBLIC",
        media: {
          create: { fileUrl: "/sample-gardens/graduation.webp" },
        },
        songs: {
          create: {
            spotifyId: "4uLU6hMCjMI75M1A2tKUQC",
            title: "Phép Màu",
            artist: "MAYDAYs, Minh Tốc",
          },
        },
        films: {
          create: {
            tmdbId: "372058",
            title: "Your Name",
            year: 2016,
          },
        },
        people: {
          create: [{ name: "Nhật Minh" }, { name: "Khánh Vy" }],
        },
      },
    });

    await prisma.memory.create({
      data: {
        plantId: lavender.id,
        userId: demoUser.id,
        title: "Chiều sương mù uống sữa đậu nành nóng",
        story:
          "Đà Lạt 16 độ, hai đứa ngồi co ro góc chợ đêm nghe nhạc acoustic. Không cần nói gì nhiều, chỉ thấy lòng bình yên đến lạ.",
        memoryDate: new Date("2025-11-12T17:30:00Z"),
        location: "Đà Lạt",
        mood: "BINH_YEN",
        privacy: "FRIENDS",
      },
    });

    await prisma.memory.create({
      data: {
        plantId: cactus.id,
        userId: demoUser.id,
        title: "Đêm bảo vệ đồ án tốt nghiệp",
        story:
          "2 giờ sáng vẫn còn sửa slide, cà phê sữa đá thứ 3 trong ngày. Vậy mà sáng hôm sau mọi thứ trôi chảy hơn mong đợi.",
        memoryDate: new Date("2025-05-20T02:00:00Z"),
        location: "Thư viện trường",
        mood: "VUI",
        privacy: "PRIVATE",
      },
    });
  }

  console.log("Seeded Memory Garden demo data successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
