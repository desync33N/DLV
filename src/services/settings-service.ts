
'use server';

import clientPromise from '@/lib/mongodb';
import { verifySession } from '@/lib/session';
import { cookies } from 'next/headers';
import { z } from 'zod';

export interface Settings {
  paymentMethods: {
    card: boolean;
    cod: boolean;
  };
}

const settingsSchema = z.object({
  paymentMethods: z.object({
    card: z.boolean(),
    cod: z.boolean(),
  }),
});

const defaultSettings: Settings = {
  paymentMethods: {
    card: true,
    cod: true,
  },
};

async function verifyAdmin(): Promise<boolean> {
    const sessionCookie = (await cookies()).get('session')?.value;
    if (!sessionCookie) return false;
    const user = await verifySession(sessionCookie);
    return user?.role === 'admin';
}

export async function getSettings(): Promise<Settings> {
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const settingsCollection = db.collection('settings');
        const settings = await settingsCollection.findOne({ _id: 'site_settings' });

        if (!settings) {
            // If no settings exist, create them with default values
            await settingsCollection.insertOne({ _id: 'site_settings', ...defaultSettings });
            return defaultSettings;
        }

        // Merge fetched settings with defaults to ensure all keys are present
        return {
            paymentMethods: {
                ...defaultSettings.paymentMethods,
                ...(settings.paymentMethods || {}),
            }
        };

    } catch (error) {
        console.error("Failed to fetch settings:", error);
        return defaultSettings; // Return defaults on error
    }
}

export async function updateSettings(settings: Settings): Promise<{ success: boolean; error?: string }> {
    if (!(await verifyAdmin())) {
        return { success: false, error: 'Unauthorized: Admins only.' };
    }

    const validated = settingsSchema.safeParse(settings);
    if (!validated.success) {
        return { success: false, error: validated.error.errors.map(e => e.message).join(', ') };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const settingsCollection = db.collection('settings');

        await settingsCollection.updateOne(
            { _id: 'site_settings' },
            { $set: validated.data },
            { upsert: true }
        );

        return { success: true };

    } catch (error) {
        console.error("Failed to update settings:", error);
        return { success: false, error: 'An unexpected error occurred.' };
    }
}
