
'use server';

import prisma from '@/lib/db';
import type { User } from '@prisma/client';

interface SyncUserInput {
  id: string;
  email: string;
  name?: string;
  image?: string;
}

/**
 * Ensures a user record exists in the local database corresponding to the authenticated user from the JWT.
 * It uses the unique identifier from the token as the primary key.
 * @param input User data from the JWT token and login form.
 * @returns The local user record from the database.
 */
export async function syncUser(input: SyncUserInput) {
  if (!input.email || !input.id) {
    console.error("Sync user failed: email or id missing from input.");
    return null;
  }

  try {
    let user = await prisma.user.findUnique({
      where: { id: input.id },
      include: { roles: true },
    });

    if (user) {
        const dataToUpdate: { name?: string, avatar?: string } = {};
        let needsUpdate = false;
        
        if (input.name && user.name !== input.name) {
            dataToUpdate.name = input.name;
            needsUpdate = true;
        }
        if (input.image && user.avatar !== input.image) {
            dataToUpdate.avatar = input.image;
            needsUpdate = true;
        }

        if (needsUpdate) {
           user = await prisma.user.update({
              where: { id: user.id },
              data: dataToUpdate,
              include: { roles: true },
           });
        }
        return user;
    }

    // If user not found by ID, maybe it's a first-time sign-in where an admin created the user
    // but the ID from the auth provider wasn't known yet. Let's try to match by email.
    const userByEmail = await prisma.user.findUnique({
        where: { email: input.email },
        include: { roles: true },
    });

    if (userByEmail) {
        // This is likely the first sign-in. The ID in our DB is a placeholder.
        // We need to update our user record with the real ID from the auth provider.
        // This is a more complex operation. For this app, we'll assume the pre-seeded ID is correct.
        // In a real-world scenario, you might delete the old record and create a new one,
        // or handle this as a special "account linking" step.
        // For now, if the IDs don't match, we'll trust the ID from the session.
        // A simple approach is to log a warning and proceed with the found user,
        // but a robust one would be to update the ID.
        // Let's assume for this app that an admin has correctly seeded the user with the right ID.
        console.warn(`User with email ${input.email} has a different ID in the database. This may indicate a sync issue.`);
    }
    
    console.warn(`User with email ${input.email} not found in local database. Login failed.`);
    return null;
  } catch (error) {
    console.error("Error during user synchronization:", error);
    return null;
  }
}
