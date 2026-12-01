import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import Facebook from "next-auth/providers/facebook";
import bcrypt from "bcryptjs";
import { cache } from "react";
import { prisma } from "./prisma";

export async function ensureUserDefaultGarden(userId: string) {
  const existing = await prisma.garden.findFirst({
    where: { userId },
    select: { id: true },
  });

  if (!existing) {
    await prisma.garden.create({
      data: {
        userId,
        name: "Vườn của tôi",
        theme: "default",
        isPublic: false,
        plants: {
          create: {
            type: "HUONG_DUONG",
            name: "Hướng dương đầu tiên",
          },
        },
      },
    });
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    Facebook({
      clientId: process.env.FACEBOOK_CLIENT_ID ?? "",
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET ?? "",
    }),
    Credentials({
      name: "Email & Mật khẩu",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mật khẩu", type: "password" },
      },
      async authorize(credentials) {
        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (!email || !password) return null;

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.passwordHash || user.isBanned) return null;

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.displayName,
          image: user.avatarUrl ?? undefined,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" || account?.provider === "facebook") {
        const email = user.email?.trim().toLowerCase();
        if (!email) return false;

        const dbUser = await prisma.user.upsert({
          where: { email },
          update: {
            displayName: user.name ?? email.split("@")[0],
            avatarUrl: user.image ?? undefined,
          },
          create: {
            email,
            displayName: user.name ?? email.split("@")[0],
            avatarUrl: user.image ?? undefined,
            provider: account.provider,
          },
        });

        if (dbUser.isBanned) return false;
        await ensureUserDefaultGarden(dbUser.id);
        user.id = dbUser.id;
        user.role = dbUser.role;
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.userId = user.id;
        token.role = user.role ?? "USER";
      } else if (token.userId) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.userId },
          select: { role: true, isBanned: true },
        });
        if (!dbUser || dbUser.isBanned) {
          delete token.userId;
          token.role = "USER";
          return token;
        }
        token.role = dbUser.role;
      } else if (token.email && !token.userId) {
        const dbUser = await prisma.user.findUnique({
          where: { email: token.email.toLowerCase() },
          select: { id: true, role: true, isBanned: true },
        });
        if (dbUser && !dbUser.isBanned) {
          token.userId = dbUser.id;
          token.role = dbUser.role;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) {
        session.user.id = token.userId;
        session.user.role = token.role ?? "USER";
      }
      return session;
    },
  },
});

export const readSession = cache(() => auth());

export async function requireAdminSession() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return null;
  }
  return session;
}
