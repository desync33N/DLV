

'use server';

import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verifySession } from '@/lib/session';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { CartItem } from './user-service';

export interface Discount {
    _id: string;
    code: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    expiresAt: Date;
    isActive: boolean;
    createdAt: Date;
    timesUsed: number;
    category?: string;
    subcategory?: string;
}

const discountSchema = z.object({
    code: z.string().min(3, 'Code must be at least 3 characters.').max(20, 'Code cannot be more than 20 characters.').toUpperCase(),
    discountType: z.enum(['percentage', 'fixed']),
    discountValue: z.coerce.number().min(0.01, 'Discount value must be positive.'),
    expiresAt: z.coerce.date(),
    isActive: z.boolean(),
    category: z.string().optional().nullable(),
    subcategory: z.string().optional().nullable(),
}).refine(data => {
    if (data.discountType === 'percentage') {
        return data.discountValue <= 100;
    }
    return true;
}, {
    message: 'Percentage discount cannot exceed 100%.',
    path: ['discountValue'],
});


async function verifyManager(): Promise<boolean> {
    const sessionCookie = (await cookies()).get('session')?.value;
    if (!sessionCookie) return false;
    const user = await verifySession(sessionCookie);
    return user?.role === 'manager';
}

export async function getDiscounts(): Promise<Discount[]> {
     if (!(await verifyManager())) {
        return [];
    }
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const discounts = await db.collection('discounts').find().sort({ createdAt: -1 }).toArray();

        return discounts.map(d => ({
            ...d,
            _id: d._id.toString(),
        })) as Discount[];
    } catch (e) {
        console.error(e);
        return [];
    }
}

export async function createDiscount(data: Omit<Discount, '_id' | 'createdAt' | 'timesUsed'>) {
    if (!(await verifyManager())) {
        return { success: false, error: 'Unauthorized' };
    }
    
    const validated = discountSchema.safeParse(data);
    if (!validated.success) {
        return { success: false, error: validated.error.errors[0].message };
    }
    
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const discountsCollection = db.collection('discounts');
        
        const existingCode = await discountsCollection.findOne({ code: validated.data.code });
        if (existingCode) {
            return { success: false, error: 'A discount with this code already exists.' };
        }

        const newDiscount = {
            ...validated.data,
            category: validated.data.category || undefined,
            subcategory: validated.data.subcategory || undefined,
            createdAt: new Date(),
            timesUsed: 0,
        };

        const result = await discountsCollection.insertOne(newDiscount);
        return { success: true, insertedId: result.insertedId.toString() };

    } catch (e) {
        console.error(e);
        return { success: false, error: 'Failed to create discount.' };
    }
}

export async function updateDiscount(data: Discount) {
     if (!(await verifyManager())) {
        return { success: false, error: 'Unauthorized' };
    }
    const { _id, ...updateData } = data;
    const validated = discountSchema.safeParse(updateData);
     if (!validated.success) {
        return { success: false, error: validated.error.errors[0].message };
    }
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');

        const dataToUpdate = {
            ...validated.data,
            category: validated.data.category || undefined,
            subcategory: validated.data.subcategory || undefined,
        };

        const result = await db.collection('discounts').updateOne(
            { _id: new ObjectId(_id) },
            { $set: dataToUpdate }
        );
        if (result.matchedCount === 0) {
            return { success: false, error: 'Discount not found.' };
        }
        return { success: true };
    } catch (e) {
        console.error(e);
        return { success: false, error: 'Failed to update discount.' };
    }
}

export async function deleteDiscount(discountId: string) {
     if (!(await verifyManager())) {
        return { success: false, error: 'Unauthorized' };
    }
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const result = await db.collection('discounts').deleteOne({ _id: new ObjectId(discountId) });
        if (result.deletedCount === 0) {
            return { success: false, error: 'Discount not found.' };
        }
        return { success: true };
    } catch (e) {
        console.error(e);
        return { success: false, error: 'Failed to delete discount.' };
    }
}


// For users
export async function validateDiscountCode(code: string): Promise<{ success: boolean; data?: Discount; error?: string }> {
    const user = await verifySession((await cookies()).get('session')?.value);
    if (!user) {
        return { success: false, error: 'Authentication required.' };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const discount = await db.collection('discounts').findOne({ code, isActive: true });
        
        if (!discount) {
            return { success: false, error: 'Invalid discount code.' };
        }

        if (new Date(discount.expiresAt) < new Date()) {
            return { success: false, error: 'This discount code has expired.' };
        }

        // Check if the cart has applicable items if the discount is category-specific
        if (discount.category) {
            const userData = await db.collection('users').findOne({ _id: new ObjectId(user._id) });
            const cartItems: CartItem[] = userData?.cart || [];
            
            if (cartItems.length === 0) {
                return { success: false, error: 'Your cart is empty. Add items to use this discount.' };
            }

            const productIds = cartItems.map(item => item.productId);
            const productsInCart = await db.collection('products').find({ _id: { $in: productIds } }).toArray();

            const isApplicable = productsInCart.some(p => {
                const categoryMatch = p.category === discount.category;
                const subcategoryMatch = !discount.subcategory || p.subcategory === discount.subcategory;
                return categoryMatch && subcategoryMatch;
            });

            if (!isApplicable) {
                let errorMsg = `This code is only valid for items in the ${discount.category}`;
                if(discount.subcategory) {
                    errorMsg += ` > ${discount.subcategory}`
                }
                errorMsg += ' category.';
                return { success: false, error: errorMsg };
            }
        }
        
        const plainDiscount = {
            ...discount,
            _id: discount._id.toString()
        } as Discount;

        return { success: true, data: plainDiscount };

    } catch (e) {
        console.error(e);
        return { success: false, error: 'An unexpected error occurred.' };
    }
}

    
