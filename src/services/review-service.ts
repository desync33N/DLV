

'use server';

import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { cookies } from 'next/headers';
import { verifySession, User } from '@/lib/session';
import { z } from 'zod';

export interface Review {
  _id: string;
  userId: string;
  productId: string;
  rating: number;
  comment?: string;
  createdAt: Date;
  user?: {
    name: string;
  }
}

export interface ReviewSubmission {
    productId: string;
    rating: number;
    comment?: string;
}

const reviewSchema = z.object({
    productId: z.string().refine((val) => ObjectId.isValid(val)),
    rating: z.number().min(1).max(5),
    comment: z.string().optional(),
});


async function updateProductRating(productId: string) {
    const client = await clientPromise;
    const db = client.db('dlv_db');
    const reviewsCollection = db.collection('reviews');
    const productsCollection = db.collection('products');
    
    const stats = await reviewsCollection.aggregate([
        { $match: { productId: new ObjectId(productId) } },
        {
            $group: {
                _id: '$productId',
                averageRating: { $avg: '$rating' },
                reviewCount: { $sum: 1 }
            }
        }
    ]).toArray();
    
    if (stats.length > 0) {
        const { averageRating, reviewCount } = stats[0];
        await productsCollection.updateOne(
            { _id: new ObjectId(productId) },
            { $set: { 
                averageRating: parseFloat(averageRating.toFixed(1)), 
                reviewCount 
            } }
        );
    } else {
         await productsCollection.updateOne(
            { _id: new ObjectId(productId) },
            { $set: { averageRating: 0, reviewCount: 0 } }
        );
    }
}


export async function getReviewsForProduct(productId: string): Promise<Review[]> {
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');

        const reviews = await db.collection('reviews').aggregate([
            { $match: { productId: new ObjectId(productId) } },
            { $sort: { createdAt: -1 } },
            {
                $lookup: {
                    from: 'users',
                    localField: 'userId',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            {
                $unwind: {
                    path: '$user',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: 1,
                    rating: 1,
                    comment: 1,
                    createdAt: 1,
                    'user.name': 1,
                    userId: 1,
                    productId: 1,
                }
            }
        ]).toArray();

        return reviews.map(review => ({
            ...review,
            _id: review._id.toString(),
            userId: review.userId.toString(),
            productId: review.productId.toString(),
            user: { name: review.user?.name || 'Anonymous' }
        })) as Review[];

    } catch (e) {
        console.error(e);
        return [];
    }
}

export async function submitReview(reviewData: ReviewSubmission) {
    try {
        const sessionCookie = (await cookies()).get('session')?.value;
        if (!sessionCookie) {
            return { success: false, error: 'You must be logged in to submit a review.' };
        }

        const user = await verifySession(sessionCookie);
        if (!user) {
            return { success: false, error: 'Invalid session. Please log in again.' };
        }

        const validatedData = reviewSchema.safeParse(reviewData);

        if (!validatedData.success) {
            return { success: false, error: 'Invalid review data.' };
        }
        
        const { productId, rating, comment } = validatedData.data;

        const client = await clientPromise;
        const db = client.db('dlv_db');

        await db.collection('reviews').insertOne({
            userId: new ObjectId(user._id),
            productId: new ObjectId(productId),
            rating,
            comment,
            createdAt: new Date(),
        });

        // After submitting, update the product's rating
        await updateProductRating(productId);
        
        return { success: true };

    } catch(e) {
        console.error(e);
        return { success: false, error: 'An unexpected error occurred.' };
    }
}
