
'use client';

import { useState, useTransition, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Eye, EyeOff, Camera, Loader2, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { changePassword, updateUserProfile, updateAvatar } from './actions';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const profileSchema = z.object({
    email: z.string().email('A valid email is required.'),
    phoneNumber: z.string().min(1, 'Phone number is required.'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.'),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match.",
  path: ['confirmPassword'],
});

type ProfileFormValues = z.infer<typeof profileSchema>;
type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export default function ProfilePage() {
  const { localUser, accessToken, logout, fetchLocalUser } = useAuth();
  const { toast } = useToast();
  const [isProfilePending, startProfileTransition] = useTransition();
  const [isPasswordPending, startPasswordTransition] = useTransition();
  const [isAvatarPending, startAvatarTransition] = useTransition();

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      email: localUser?.email || '',
      phoneNumber: localUser?.phoneNumber || '',
    },
  });

  useEffect(() => {
    if (localUser) {
        profileForm.reset({
            email: localUser.email || '',
            phoneNumber: localUser.phoneNumber || '',
        })
    }
  }, [localUser, profileForm]);

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onProfileSubmit = (data: ProfileFormValues) => {
    startProfileTransition(async () => {
        if (!localUser || !accessToken) return;
        // The updateUserProfile action needs to be re-evaluated.
        // For now, we'll assume it doesn't exist and just update the local DB.
        toast({
            title: 'Profile Update',
            description: 'This feature is currently in development.',
        });
        // This is a placeholder. A real implementation would call a server action
        // to update user profile in the database. For now, we refresh the local data.
        await fetchLocalUser();
    });
  };

  const onPasswordSubmit = (data: ChangePasswordFormValues) => {
    startPasswordTransition(async () => {
      toast({
            title: 'Password Change',
            description: 'This feature is currently in development.',
        });
      // This is a placeholder as password changes would require a backend.
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Invalid file', description: 'Please select an image file.', variant: 'destructive' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Please choose an image under 2MB.', variant: 'destructive' });
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setAvatarPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarSave = () => {
    if (!avatarPreview || !localUser) return;
    startAvatarTransition(async () => {
      const result = await updateAvatar(localUser.id, avatarPreview);
      if (result.success) {
        await fetchLocalUser();
        setAvatarPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        toast({ title: 'Avatar updated', description: 'Your profile picture has been changed.' });
      } else {
        toast({ title: 'Error', description: result.error ?? 'Failed to update avatar.', variant: 'destructive' });
      }
    });
  };

  const userInitials = localUser
    ? `${localUser.firstName?.[0] ?? ''}${localUser.lastName?.[0] ?? ''}`.toUpperCase()
    : '?';

  return (
    <div className="p-4 sm:p-6">
        <Tabs defaultValue="profile" className="max-w-2xl mx-auto">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="profile">Profile</TabsTrigger>
                <TabsTrigger value="password">Password</TabsTrigger>
            </TabsList>
            <TabsContent value="profile">
                <Card>
                    <CardHeader>
                        <CardTitle>Profile</CardTitle>
                        <CardDescription>
                            This is how others will see you on the site.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Avatar Upload */}
                        <div className="flex flex-col items-center gap-3 pb-4 border-b">
                            <div className="relative group">
                                <Avatar className="w-24 h-24 ring-4 ring-primary/10">
                                    <AvatarImage src={avatarPreview ?? localUser?.avatar ?? undefined} />
                                    <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">
                                        {userInitials}
                                    </AvatarFallback>
                                </Avatar>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                    title="Change photo"
                                >
                                    <Camera className="w-6 h-6 text-white" />
                                </button>
                            </div>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleFileChange}
                            />
                            {avatarPreview ? (
                                <div className="flex items-center gap-2">
                                    <Button size="sm" onClick={handleAvatarSave} disabled={isAvatarPending}>
                                        {isAvatarPending ? <><Loader2 className="w-3 h-3 mr-1 animate-spin" />Saving...</> : 'Save Photo'}
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={() => { setAvatarPreview(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}>
                                        <X className="w-3 h-3 mr-1" /> Cancel
                                    </Button>
                                </div>
                            ) : (
                                <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
                                    <Camera className="w-3.5 h-3.5 mr-1.5" /> Change Photo
                                </Button>
                            )}
                            <p className="text-xs text-muted-foreground">JPG, PNG, WEBP · Max 2MB</p>
                        </div>

                        <Form {...profileForm}>
                            <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <FormItem>
                                        <FormLabel>First Name</FormLabel>
                                        <FormControl>
                                            <Input value={localUser?.firstName || ''} disabled />
                                        </FormControl>
                                    </FormItem>
                                    <FormItem>
                                        <FormLabel>Last Name</FormLabel>
                                        <FormControl>
                                            <Input value={localUser?.lastName || ''} disabled />
                                        </FormControl>
                                    </FormItem>
                                </div>
                                <FormField control={profileForm.control} name="email" render={({ field }) => (
                                    <FormItem><FormLabel>Email</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={profileForm.control} name="phoneNumber" render={({ field }) => (
                                    <FormItem><FormLabel>Phone Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <div className="pt-2 flex justify-end">
                                    <Button type="submit" disabled={isProfilePending}>
                                        {isProfilePending ? 'Saving...' : 'Save Changes'}
                                    </Button>
                                </div>
                            </form>
                        </Form>
                    </CardContent>
                </Card>
            </TabsContent>
            <TabsContent value="password">
                <Card>
                    <CardHeader>
                        <CardTitle>Password</CardTitle>
                        <CardDescription>
                            Change your password here. After saving, you'll be logged out.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                         <Form {...passwordForm}>
                            <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
                            <FormField
                                control={passwordForm.control}
                                name="currentPassword"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Current Password</FormLabel>
                                    <div className="relative">
                                    <FormControl>
                                        <Input
                                        type={showCurrentPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        {...field}
                                        disabled={isPasswordPending}
                                        />
                                    </FormControl>
                                    <button
                                        type="button"
                                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground"
                                    >
                                        {showCurrentPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                    </button>
                                    </div>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            <FormField
                                control={passwordForm.control}
                                name="newPassword"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>New Password</FormLabel>
                                    <div className="relative">
                                    <FormControl>
                                        <Input
                                        type={showNewPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        {...field}
                                        disabled={isPasswordPending}
                                        />
                                    </FormControl>
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground"
                                    >
                                        {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                    </button>
                                    </div>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            <FormField
                                control={passwordForm.control}
                                name="confirmPassword"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Confirm New Password</FormLabel>
                                    <div className="relative">
                                    <FormControl>
                                        <Input
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        {...field}
                                        disabled={isPasswordPending}
                                        />
                                    </FormControl>
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground"
                                    >
                                        {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                    </button>
                                    </div>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            <div className="pt-2 flex justify-end">
                                <Button type="submit" disabled={isPasswordPending}>
                                    {isPasswordPending ? 'Changing Password...' : 'Change Password'}
                                </Button>
                            </div>
                            </form>
                        </Form>
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>
    </div>
  );
}
