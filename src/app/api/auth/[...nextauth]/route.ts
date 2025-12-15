
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import prisma from "@/lib/db";
import bcrypt from 'bcrypt';

export const { 
    handlers: { GET, POST },
    signIn, 
    signOut, 
    auth 
} = NextAuth({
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
        if (!credentials?.phoneNumber || !credentials.password) {
          throw new Error("Please enter your phone number and password.");
        }

        const user = await prisma.user.findFirst({
          where: { phoneNumber: credentials.phoneNumber as string },
        });

        if (!user) {
          throw new Error("No user found with this phone number.");
        }
        
        let isPasswordValid = false;
        
        // Scenario 1: User has a hashed password in the database
        if (user.password && user.password.startsWith('$2b$')) {
          isPasswordValid = await bcrypt.compare(credentials.password as string, user.password);
        } else {
          // Scenario 2: User has a plain-text password from user manager OR
          // Scenario 3: User was seeded without a password (null)
          // In both cases, we check against the default password.
          isPasswordValid = (credentials.password === 'Welcome2PMO');
        }

        if (isPasswordValid) {
          return { id: user.id, name: user.name, email: user.email };
        }
        
        throw new Error("Incorrect password. Please try again.");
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
    error: '/login', // Redirect to login page on error
  }
});
