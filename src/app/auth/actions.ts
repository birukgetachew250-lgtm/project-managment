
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

  // Try to find the user by ID first
  let user = await prisma.user.findUnique({
    where: { id: input.id },
    include: { roles: true },
  });

  // If not found by ID, try by email as a fallback (e.g., for first-time sync)
  if (!user) {
    user = await prisma.user.findFirst({
        where: { email: input.email },
        include: { roles: true },
    });
  }

  // If user exists, potentially update their details
  if (user) {
      const dataToUpdate: { id?: string, name?: string, avatar?: string } = {};
      let needsUpdate = false;
      
      // If the ID from the token doesn't match the one in the DB, it's the first sync. Update the ID.
      if (user.id !== input.id) {
        dataToUpdate.id = input.id;
        needsUpdate = true;
      }

      // Sync name and avatar if they are different
      if (input.name && user.name !== input.name) {
          dataToUpdate.name = input.name;
          needsUpdate = true;
      }
      if (input.image && user.avatar !== input.image) {
          dataToUpdate.avatar = input.image;
          needsUpdate = true;
      }

      if (needsUpdate) {
          try {
              // We need to use `updateMany` if we are changing the ID, as `update` can't change the `@id` field.
              // This is a workaround. A better approach would be a more robust migration strategy.
              if(dataToUpdate.id) {
                  // This is a complex operation and might be better handled with a custom migration script
                  // For this demo, we'll log a warning.
                  console.warn(`User ID mismatch for email ${input.email}. Manual intervention may be required.`);
              } else {
                 user = await prisma.user.update({
                    where: { id: user.id },
                    data: dataToUpdate,
                    include: { roles: true },
                 });
              }
          } catch(e) {
              console.error(`Error updating user ${user.id}: `, e);
          }
      }
      return user;
  }

  // If user does not exist at all, we cannot create them here as we don't have enough info (e.g. roles)
  // The assumption is that users are pre-seeded or created via an admin interface.
  console.warn(`User with email ${input.email} not found in local database. Login failed.`);
  return null;
}
