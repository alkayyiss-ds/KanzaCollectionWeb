import crypto from "node:crypto";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { hashPassword, verifyPassword } from "@/security/password";
import { getSessionSecret } from "@/security/crypto";

export class EmailNotVerifiedError extends CredentialsSignin {
  code = "email_not_verified";
}

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(150),
  password: z.string().min(1).max(128),
});

const providers = [
  Credentials({
    id: "credentials",
    name: "Gmail & Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(rawCredentials) {
      const parsed = credentialsSchema.safeParse(rawCredentials);
      if (!parsed.success) return null;

      const user = await prisma.user.findUnique({
        where: { email: parsed.data.email },
      });

      if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
        return null;
      }

      if (!user.emailVerifiedAt) {
        throw new EmailNotVerifiedError();
      }

      return {
        id: user.id,
        name: user.name,
        email: user.email,
      };
    },
  }),
  ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
    ? [
        Google({
          clientId: process.env.AUTH_GOOGLE_ID,
          clientSecret: process.env.AUTH_GOOGLE_SECRET,
        }),
      ]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET || getSessionSecret(),
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  pages: {
    signIn: "/login",
  },
  trustHost: true,
  providers,
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        // Require Google OIDC verified email flag and a valid email address
        if (!user.email || profile?.email_verified !== true) {
          return false;
        }
        const email = user.email.toLowerCase();
        const existing = await prisma.user.findUnique({ where: { email } });
        if (!existing) {
          const created = await prisma.user.create({
            data: {
              name: user.name || email.split("@")[0],
              email,
              passwordHash: hashPassword(crypto.randomUUID()),
              emailVerifiedAt: new Date(),
            },
          });
          user.id = created.id;
        } else {
          if (!existing.emailVerifiedAt) {
            // Rotate pre-hijacked passwordHash & clear activation tokens when upgrading via OAuth
            await prisma.user.update({
              where: { id: existing.id },
              data: {
                name: user.name || existing.name,
                passwordHash: hashPassword(crypto.randomUUID()),
                emailVerifiedAt: new Date(),
                activationTokenHash: null,
                activationExpiresAt: null,
              },
            });
          }
          user.id = existing.id;
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && typeof token.userId === "string") {
        session.user.id = token.userId;
      }
      return session;
    },
  },
});

/**
 * Convenience helper for Server Components and Route Handlers to get the authenticated user ID.
 */
export async function getAuthenticatedUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}
