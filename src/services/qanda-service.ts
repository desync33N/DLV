

'use server';

import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { cookies } from 'next/headers';
import { verifySession, User } from '@/lib/session';
import { z } from 'zod';

export interface QAndA {
  _id: string;
  productId: string;
  productName: string;
  question: string;
  questionByUserId: string;
  questionByUserName: string;
  questionedAt: Date;
  answer?: string;
  answeredByUserId?: string;
  answeredByUserName?: string;
  answeredAt?: Date;
  isPublic: boolean;
}

const questionSchema = z.object({
    productId: z.string().refine((val) => ObjectId.isValid(val)),
    question: z.string().min(10, 'Question must be at least 10 characters.'),
});

const answerSchema = z.object({
    questionId: z.string().refine((val) => ObjectId.isValid(val)),
    answer: z.string().min(10, 'Answer must be at least 10 characters.'),
});

async function getCurrentUser(): Promise<User | null> {
    const sessionCookie = (await cookies()).get('session')?.value;
    if (!sessionCookie) return null;
    return await verifySession(sessionCookie);
}

// For users
export async function askQuestion(productId: string, questionText: string) {
    const user = await getCurrentUser();
    if (!user) {
        return { success: false, error: 'You must be logged in to ask a question.' };
    }

    const validated = questionSchema.safeParse({ productId, question: questionText });
    if (!validated.success) {
        return { success: false, error: validated.error.errors[0].message };
    }
    
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        
        const product = await db.collection('products').findOne({ _id: new ObjectId(productId) });
        if (!product) {
            return { success: false, error: 'Product not found.' };
        }

        await db.collection('qanda').insertOne({
            productId: new ObjectId(productId),
            productName: product.name,
            question: questionText,
            questionByUserId: new ObjectId(user._id),
            questionByUserName: user.name,
            questionedAt: new Date(),
            isPublic: false,
        });

        return { success: true };

    } catch (e) {
        console.error(e);
        return { success: false, error: 'An unexpected error occurred.' };
    }
}

// For product pages (public view)
export async function getPublicQuestions(productId: string): Promise<QAndA[]> {
    try {
        if (!ObjectId.isValid(productId)) return [];

        const client = await clientPromise;
        const db = client.db('dlv_db');

        const questions = await db.collection('qanda').find({
            productId: new ObjectId(productId),
            isPublic: true,
            answer: { $exists: true }
        }).sort({ questionedAt: -1 }).toArray();

        return questions.map(q => ({
            ...q,
            _id: q._id.toString(),
            productId: q.productId.toString(),
            questionByUserId: q.questionByUserId.toString(),
            answeredByUserId: q.answeredByUserId ? q.answeredByUserId.toString() : undefined,
        })) as QAndA[];

    } catch (e) {
        console.error(e);
        return [];
    }
}


// For manager dashboard
async function verifyAdminOrManager(): Promise<User | null> {
    const user = await getCurrentUser();
    if (user && (user.role === 'admin' || user.role === 'manager')) {
        return user;
    }
    return null;
}

export async function getAllQuestions(): Promise<QAndA[]> {
    const user = await verifyAdminOrManager();
    if (!user) return [];

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const questions = await db.collection('qanda').find().sort({ questionedAt: -1 }).toArray();

        return questions.map(q => ({
            ...q,
            _id: q._id.toString(),
            productId: q.productId.toString(),
            questionByUserId: q.questionByUserId.toString(),
            answeredByUserId: q.answeredByUserId ? q.answeredByUserId.toString() : undefined,
        })) as QAndA[];
    } catch(e) {
        console.error(e);
        return [];
    }
}

export async function answerQuestion(questionId: string, answerText: string) {
    const user = await verifyAdminOrManager();
    if (!user) {
        return { success: false, error: 'Unauthorized' };
    }
    
    const validated = answerSchema.safeParse({ questionId, answer: answerText });
    if (!validated.success) {
        return { success: false, error: validated.error.errors[0].message };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');

        const result = await db.collection('qanda').updateOne(
            { _id: new ObjectId(questionId) },
            { 
                $set: {
                    answer: answerText,
                    answeredByUserId: new ObjectId(user._id),
                    answeredByUserName: user.name,
                    answeredAt: new Date(),
                }
            }
        );

        if (result.matchedCount === 0) {
            return { success: false, error: 'Question not found.' };
        }

        return { success: true };
    } catch(e) {
        console.error(e);
        return { success: false, error: 'Database error.' };
    }
}


export async function setQuestionVisibility(questionId: string, isPublic: boolean) {
    const user = await verifyAdminOrManager();
    if (!user) {
        return { success: false, error: 'Unauthorized' };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');

        const question = await db.collection('qanda').findOne({ _id: new ObjectId(questionId) });
        if (!question) {
            return { success: false, error: 'Question not found.' };
        }

        if (isPublic && !question.answer) {
             return { success: false, error: 'You must answer a question before making it public.' };
        }

        const result = await db.collection('qanda').updateOne(
            { _id: new ObjectId(questionId) },
            { $set: { isPublic } }
        );

        if (result.matchedCount === 0) {
            return { success: false, error: 'Failed to update visibility.' };
        }

        return { success: true };
    } catch(e) {
        console.error(e);
        return { success: false, error: 'Database error.' };
    }
}
