import type { Metadata } from "next";
import { Be_Vietnam_Pro, Playfair_Display } from "next/font/google";
import "./globals.css";
import { GardenSidebar, Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { readSession } from "@/lib/auth";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Memory Garden — Khu vườn ký ức dành cho Gen Z Việt",
  description:
    "Mỗi ký ức là một hạt giống. Lưu giữ ảnh, nhạc và phim gắn với khoảnh khắc của bạn — để năm sau quay lại, vườn vẫn nở hoa.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await readSession();
  const user = session?.user;

  return (
    <html lang="vi" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${beVietnamPro.variable} ${playfairDisplay.variable} antialiased min-h-screen flex flex-col bg-surface text-on-surface`}
      >
        <div id="dau-trang" className="flex flex-1">
          {user ? <GardenSidebar user={user} /> : <Navbar />}
          <div className="flex min-w-0 flex-1 flex-col">
            <main className={user ? "flex-1 pt-16 md:pt-0" : "flex-1 pt-16"}>
              {children}
            </main>
            <Footer signedIn={Boolean(user)} />
          </div>
        </div>
      </body>
    </html>
  );
}
