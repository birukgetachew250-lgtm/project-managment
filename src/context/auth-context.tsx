
'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import type { Role, User as PrismaUser } from '@prisma/client';
import { allPermissions as ALL_PERMISSIONS } from '@/lib/permissions';
import { useToast } from '@/hooks/use-toast';
import { useIdle } from 'react-use';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { syncUser } from '@/app/auth/actions';

type LocalUser = PrismaUser & { roles: Role[] };

interface AuthContextType {
  localUser: LocalUser | null;
  loading: boolean;
  isAdmin: boolean;
  permissions: Set<string>;
  logout: () => void;
  hasPermission: (permission: string | string[]) => boolean;
  fetchLocalUser: () => Promise<void>;
  accessToken: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function InactivityWarningDialog({ open, onConfirm, onIdle }: { open: boolean, onConfirm: () => void, onIdle: () => void }) {
    const [countdown, setCountdown] = useState(60);

    useEffect(() => {
        if (open) {
            setCountdown(60);
        }
    }, [open]);

    useEffect(() => {
        if (open && countdown > 0) {
            const timer = setInterval(() => {
                setCountdown(prev => prev - 1);
            }, 1000);
            return () => clearInterval(timer);
        } else if (open && countdown === 0) {
            onIdle();
        }
    }, [open, countdown, onIdle]);

    return (
        <AlertDialog open={open}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you still there?</AlertDialogTitle>
                    <AlertDialogDescription>
                        You've been inactive for a while. You will be logged out in {countdown} seconds for security reasons.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction onClick={onConfirm}>Stay Logged In</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { data: session, status } = useSession();
  const [localUser, setLocalUser] = useState<LocalUser | null>(null);
  const [userPermissions, setUserPermissions] = useState<Set<string>>(new Set());
  const [authContextLoading, setAuthContextLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();
  
  const [showIdleWarning, setShowIdleWarning] = useState(false);
  const isIdle = useIdle(14 * 60 * 1000, false); // 14 minutes

  const logout = useCallback(() => {
    signOut({ redirect: false }).then(() => {
      setLocalUser(null);
      setUserPermissions(new Set());
      localStorage.removeItem('localUser'); // Clear local storage on logout
      router.push('/login');
    });
  }, [router]);
  
  const fetchLocalUser = useCallback(async () => {
    if (session?.user?.id) {
      setAuthContextLoading(true);
      try {
        const syncedUser = await syncUser({
          id: session.user.id,
          email: session.user.email || '',
          name: session.user.name || '',
        });

        if (syncedUser) {
          setLocalUser(syncedUser);
          
          const allPermissions = new Set<string>();
          syncedUser.roles?.forEach(role => {
              if (role.name === 'Admin') {
                ALL_PERMISSIONS.forEach(p => allPermissions.add(p));
              } else {
                role.permissions?.forEach(p => allPermissions.add(p));
              }
          });
          setUserPermissions(allPermissions);
        } else {
            toast({ title: "Authentication Error", description: "Could not synchronize your user account. Please log in again.", variant: "destructive" });
            logout();
        }
      } catch (e) {
        console.error("Failed to fetch local user details:", e);
        toast({ title: "Error", description: "An error occurred while fetching your account details.", variant: "destructive" });
        logout();
      } finally {
        setAuthContextLoading(false);
      }
    } else if (status !== 'loading') {
      setLocalUser(null);
      setUserPermissions(new Set());
      setAuthContextLoading(false);
    }
  }, [session, logout, toast, status]);

  useEffect(() => {
      fetchLocalUser();
  }, [fetchLocalUser]);


  useEffect(() => {
      if (isIdle && session) {
          setShowIdleWarning(true);
      }
  }, [isIdle, session]);

  const handleIdleConfirm = () => {
    setShowIdleWarning(false);
  };

  const handleIdleLogout = () => {
      setShowIdleWarning(false);
      logout();
      toast({
          title: "Session Timed Out",
          description: "You have been logged out due to inactivity.",
          variant: 'destructive',
      });
  };
  
  const hasPermission = useCallback((permission: string | string[]) => {
    const isAdmin = localUser?.roles?.some(role => role.name === 'Admin') ?? false;
    if (isAdmin) {
        return true;
    }
    if (Array.isArray(permission)) {
      return permission.some(p => userPermissions.has(p));
    }
    return userPermissions.has(permission);
  }, [userPermissions, localUser]);

  const isAdmin = useMemo(() => localUser?.roles?.some(role => role.name === 'Admin') ?? false, [localUser]);
  const permissions = useMemo(() => userPermissions, [userPermissions]);
  
  const loading = status === 'loading' || authContextLoading;

  const value: AuthContextType = {
    localUser,
    loading,
    isAdmin,
    permissions,
    logout,
    hasPermission,
    fetchLocalUser,
    accessToken: (session as any)?.accessToken || null,
  };

  return (
    <AuthContext.Provider value={value}>
        {children}
        <InactivityWarningDialog 
            open={showIdleWarning}
            onConfirm={handleIdleConfirm}
            onIdle={handleIdleLogout}
        />
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
