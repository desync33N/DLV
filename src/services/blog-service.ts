
'use server';

import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verifySession, User } from '@/lib/session';
import { cookies } from 'next/headers';
import { z } from 'zod';

export interface BlogPost {
    _id: string;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    imageUrl: string;
    hint: string;
    isPublished: boolean;
    authorId: string;
    authorName: string;
    createdAt: Date;
    updatedAt: Date;
}

const blogPostSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters.'),
  excerpt: z.string().min(10, 'Excerpt must be at least 10 characters.'),
  content: z.string().min(50, 'Content must be at least 50 characters.'),
  imageUrl: z.string().url('Please provide a valid image URL.'),
  hint: z.string().optional(),
  isPublished: z.boolean(),
});

function generateSlug(title: string): string {
    return title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '') // remove non-alphanumeric characters except spaces and hyphens
        .trim()
        .replace(/\s+/g, '-') // replace spaces with hyphens
        .replace(/-+/g, '-'); // replace multiple hyphens with a single one
}

async function verifyAdmin(): Promise<User | null> {
    const sessionCookie = (await cookies()).get('session')?.value;
    if (!sessionCookie) return null;
    const user = await verifySession(sessionCookie);
    return user?.role === 'admin' ? user : null;
}

// --- Public Functions ---

export async function getPublishedBlogPosts(limit?: number): Promise<BlogPost[]> {
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const postsCollection = db.collection('posts');
        
        let query = postsCollection.find({ isPublished: true }).sort({ createdAt: -1 });
        if (limit) {
            query = query.limit(limit);
        }

        const posts = await query.toArray();

        return posts.map(post => ({
            ...post,
            _id: post._id.toString(),
            authorId: post.authorId.toString(),
        })) as BlogPost[];
    } catch (e) {
        console.error(e);
        return [];
    }
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const post = await db.collection('posts').findOne({ slug: slug, isPublished: true });

        if (!post) {
            return null;
        }

        return {
            ...post,
            _id: post._id.toString(),
            authorId: post.authorId.toString(),
        } as BlogPost;
    } catch (e) {
        console.error(e);
        return null;
    }
}


// --- Admin Functions ---

export async function getAllBlogPosts(): Promise<BlogPost[]> {
    const admin = await verifyAdmin();
    if (!admin) return [];

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const posts = await db.collection('posts').find().sort({ createdAt: -1 }).toArray();

        return posts.map(post => ({
            ...post,
            _id: post._id.toString(),
            authorId: post.authorId.toString(),
        })) as BlogPost[];
    } catch (e) {
        console.error(e);
        return [];
    }
}

export async function createBlogPost(data: z.infer<typeof blogPostSchema>) {
    const admin = await verifyAdmin();
    if (!admin) return { success: false, error: 'Unauthorized' };
    
    const validated = blogPostSchema.safeParse(data);
    if (!validated.success) {
        return { success: false, error: validated.error.errors[0].message };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const postsCollection = db.collection('posts');
        
        const slug = generateSlug(validated.data.title);
        const existingPost = await postsCollection.findOne({ slug });
        if (existingPost) {
            return { success: false, error: 'A post with this title already exists, creating a duplicate slug. Please choose a unique title.' };
        }

        const newPost = {
            ...validated.data,
            slug,
            authorId: new ObjectId(admin._id),
            authorName: admin.name,
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        const result = await postsCollection.insertOne(newPost);
        return { success: true, insertedId: result.insertedId.toString() };

    } catch (e) {
        console.error(e);
        return { success: false, error: 'Failed to create blog post.' };
    }
}

export async function updateBlogPost(postId: string, data: z.infer<typeof blogPostSchema>) {
    const admin = await verifyAdmin();
    if (!admin) return { success: false, error: 'Unauthorized' };

    if (!ObjectId.isValid(postId)) {
        return { success: false, error: 'Invalid Post ID.' };
    }
    
    const validated = blogPostSchema.safeParse(data);
    if (!validated.success) {
        return { success: false, error: validated.error.errors[0].message };
    }
    
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const postsCollection = db.collection('posts');

        const slug = generateSlug(validated.data.title);
        const existingPostWithSlug = await postsCollection.findOne({ slug, _id: { $ne: new ObjectId(postId) } });
        if (existingPostWithSlug) {
            return { success: false, error: 'Another post with this title already exists.' };
        }

        const dataToUpdate = {
            ...validated.data,
            slug,
            updatedAt: new Date(),
        };

        const result = await postsCollection.updateOne(
            { _id: new ObjectId(postId) },
            { $set: dataToUpdate }
        );

        if (result.matchedCount === 0) {
            return { success: false, error: 'Post not found.' };
        }
        
        return { success: true, slug: slug };
    } catch (e) {
        console.error(e);
        return { success: false, error: 'Failed to update post.' };
    }
}


export async function deleteBlogPost(postId: string) {
    const admin = await verifyAdmin();
    if (!admin) return { success: false, error: 'Unauthorized' };

    if (!ObjectId.isValid(postId)) {
        return { success: false, error: 'Invalid Post ID.' };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const result = await db.collection('posts').deleteOne({ _id: new ObjectId(postId) });

        if (result.deletedCount === 0) {
            return { success: false, error: 'Post not found.' };
        }
        
        return { success: true };
    } catch(e) {
        console.error(e);
        return { success: false, error: 'Failed to delete post.' };
    }
}
