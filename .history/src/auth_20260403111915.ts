
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import prisma from "@/lib/db";
import bcrypt from 'bcrypt';

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  secret: process.env.AUTH_SECRET || "your-super-secret-key",
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        console.log('--- Authorize Function Start ---');
        console.log('Received credentials:', { email: credentials?.email });

        if (!credentials?.email || !credentials.password) {
          console.error('Missing email or password.');
          throw new Error("Please enter your email and password.");
        }

        const user = await prisma.user.findFirst({
          where: { email: (credentials.email as string).toLowerCase().trim() },
        });

        if (!user) {
          console.error(`No user found with email: ${credentials.email}`);
          throw new Error("No user found with this email address.");
        }
        
        console.log('User found in DB:', { id: user.id, name: user.name });

        let isPasswordValid = false;
        
        // Scenario 1: User has a hashed password in the database
        if (user.password && user.password.startsWith('$2b$')) {
          console.log('Password appears to be hashed. Comparing with bcrypt...');
          isPasswordValid = await bcrypt.compare(credentials.password as string, user.password);
        } else {
          // Scenario 2: User has a plain-text password from user manager OR
          // Scenario 3: User was seeded without a password (null)
          // In both cases, we check against the default password.
          console.log('Password is not hashed. Comparing against default password.');
          isPasswordValid = (credentials.password === 'Welcome2PMO');
        }

        console.log('Password validation result:', isPasswordValid);

        if (isPasswordValid) {
          console.log('Authentication successful for user:', user.name);
          console.log('--- Authorize Function End (Success) ---');
          return { id: user.id, name: user.name, email: user.email };
        }
        
        console.error('Incorrect password for user:', user.name);
        console.log('--- Authorize Function End (Failure) ---');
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
