import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import prisma from "@/lib/db";
import bcrypt from 'bcrypt';

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  secret: process.env.AUTH_SECRET || "your-super-secret-key",
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        phoneNumber: { label: "Phone Number", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials.phoneNumber || !credentials.password) {
          return null;
        }

        const user = await prisma.user.findFirst({
          where: { phoneNumber: credentials.phoneNumber as string },
        });

        if (!user) {
          return null;
        }
        
        // In a real application, you would have hashed passwords.
        // For this demo, we'll assume the password 'Welcome2PMO' is valid for everyone for now.
        // A proper implementation would use bcrypt.compare
        const isPasswordValid = (credentials.password === 'Welcome2PMO') || (user.password && await bcrypt.compare(credentials.password as string, user.password));

        if (isPasswordValid) {
          return { id: user.id, name: user.name, email: user.email };
        }
        
        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
  }
});