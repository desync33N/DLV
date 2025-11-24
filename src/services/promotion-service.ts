
'use server';

import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verifySession, User } from '@/lib/session';
import { cookies } from 'next/headers';
import { z } from 'zod';

export interface Promotion {
    _id: string;
    title: string;
    imageUrl: string;
    linkUrl: string;
    startDate: Date;
    endDate: Date;
    isActive: boolean;
    createdAt: Date;
}

const promotionSchema = z.object({
  title: z.string().min(3, 'Title is required.'),
  imageUrl: z.string().url('A valid image URL is required.'),
  linkUrl: z.string().url('A valid link URL is required.'),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  isActive: z.boolean(),
});

async function getCurrentUser(): Promise<User | null> {
    const sessionCookie = (await cookies()).get('session')?.value;
    if (!sessionCookie) return null;
    return await verifySession(sessionCookie);
}

async function verifyAdminOrManager(): Promise<User | null> {
    const user = await getCurrentUser();
    if (user && (user.role === 'admin' || user.role === 'manager')) {
        return user;
    }
    return null;
}

export async function getPromotions(): Promise<Promotion[]> {
    // This is a manager-only function for the admin dashboard.
     if (!(await verifyAdminOrManager())) {
        return [];
    }
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const promotions = await db.collection('promotions').find().sort({ createdAt: -1 }).toArray();

        return promotions.map(p => ({
            ...p,
            _id: p._id.toString(),
        })) as Promotion[];
    } catch (e) {
        console.error(e);
        return [];
    }
}

export async function getActivePromotions(): Promise<Promotion[]> {
    // This is a public function to get banners for the storefront.
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const now = new Date();
        
        const promotions = await db.collection('promotions').find({
            isActive: true,
            startDate: { $lte: now },
            endDate: { $gte: now },
        }).sort({ createdAt: -1 }).toArray();

        return promotions.map(p => ({
            ...p,
            _id: p._id.toString(),
        })) as Promotion[];
    } catch (e) {
        console.error(e);
        return [];
    }
}


export async function createPromotion(data: Omit<Promotion, '_id' | 'createdAt'>) {
    if (!(await verifyAdminOrManager())) {
        return { success: false, error: 'Unauthorized' };
    }
    
    const validated = promotionSchema.safeParse(data);
    if (!validated.success) {
        return { success: false, error: validated.error.errors.map(e => e.message).join(', ') };
    }
    
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        
        const newPromotion = {
            ...validated.data,
            createdAt: new Date(),
        };

        const result = await db.collection('promotions').insertOne(newPromotion);
        return { success: true, insertedId: result.insertedId.toString() };

    } catch (e) {
        console.error(e);
        return { success: false, error: 'Failed to create promotion.' };
    }
}

export async function updatePromotion(data: Promotion) {
     if (!(await verifyAdminOrManager())) {
        return { success: false, error: 'Unauthorized' };
    }
    const { _id, ...updateData } = data;
    const validated = promotionSchema.safeParse(updateData);
     if (!validated.success) {
        return { success: false, error: validated.error.errors.map(e => e.message).join(', ') };
    }
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');

        const result = await db.collection('promotions').updateOne(
            { _id: new ObjectId(_id) },
            { $set: validated.data }
        );
        if (result.matchedCount === 0) {
            return { success: false, error: 'Promotion not found.' };
        }
        return { success: true };
    } catch (e) {
        console.error(e);
        return { success: false, error: 'Failed to update promotion.' };
    }
}

export async function deletePromotion(promotionId: string) {
     if (!(await verifyAdminOrManager())) {
        return { success: false, error: 'Unauthorized' };
    }
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const result = await db.collection('promotions').deleteOne({ _id: new ObjectId(promotionId) });
        if (result.deletedCount === 0) {
            return { success: false, error: 'Promotion not found.' };
        }
        return { success: true };
    } catch (e) {
        console.error(e);
        return { success: false, error: 'Failed to delete promotion.' };
    }
}
