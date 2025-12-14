
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { cn } from "@/lib/utils";
import { AuthProvider } from "@/context/auth-context";
import { SessionProvider } from "next-auth/react";
import { auth } from "@/app/api/auth/[...nextauth]/route";
import { AuthShell } from "@/components/auth-shell";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: {
    default: "Zemen Bank EPMO",
    template: "%s | Zemen Bank EPMO",
  },
  description: "A project management solution to assign tasks and manage activity online.",
  manifest: "/manifest.json",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#D02149",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          "min-h-screen bg-background font-sans antialiased",
          inter.variable
        )}
      >
        <SessionProvider session={session}>
            <AuthProvider>
                <AuthShell>{children}</AuthShell>
            </AuthProvider>
        </SessionProvider>
        <Toaster />
      </body>
    </html>
  );
}
