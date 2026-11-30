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

        if (!user || !user.passwordHash) return null;

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.displayName,
          image: user.avatarUrl ?? undefined,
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

        await ensureUserDefaultGarden(dbUser.id);
        user.id = dbUser.id;
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.userId = user.id;
      } else if (token.email && !token.userId) {
        const dbUser = await prisma.user.findUnique({
          where: { email: token.email.toLowerCase() },
          select: { id: true },
        });
        if (dbUser) token.userId = dbUser.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) {
        session.user.id = token.userId;
      }
      return session;
    },
  },
});

export const readSession = cache(() => auth());
