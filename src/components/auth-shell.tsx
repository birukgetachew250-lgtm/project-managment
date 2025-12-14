
"use client";

import { useAuth } from "@/context/auth-context";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect } from "react";
import { ZemenLogo } from "./logo";
import { useSession } from "next-auth/react";

const publicPaths = ["/login", "/register"];

function AuthLoadingScreen() {
  return (
    <div className="h-screen w-full flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <ZemenLogo className="w-12 h-12 animate-pulse" />
        <p className="text-muted-foreground">Loading your workspace...</p>
      </div>
    </div>
  );
}

export function AuthShell({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const loading = status === 'loading';

  useEffect(() => {
    if (!loading) {
      if (!session && !publicPaths.includes(pathname)) {
        router.replace("/login");
      } else if (session && publicPaths.includes(pathname)) {
        router.replace("/dashboard");
      }
    }
  }, [loading, session, router, pathname]);

  if (loading) {
    return <AuthLoadingScreen />;
  }

  // If user is not authenticated and is on a public path, show the page.
  if (!session && publicPaths.includes(pathname)) {
    return <>{children}</>;
  }
  
  // If user is not authenticated and tries to access a protected route, show loading while redirecting.
  if (!session) {
    return <AuthLoadingScreen />;
  }
  
  // If user is authenticated and on a public path, show loading while redirecting.
  if (publicPaths.includes(pathname)) {
      return <AuthLoadingScreen />;
  }
  
  // If authenticated and on a protected route, render the children (which will be wrapped in AppShell via layouts)
  return <>{children}</>;
}
