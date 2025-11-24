

'use server';

import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verifySession } from '@/lib/session';
import { cookies } from 'next/headers';
import { z } from 'zod';

export interface Subcategory {
    name: string;
    productCount: number;
}

export interface Category {
    _id: string;
    name: string;
    subcategories: Subcategory[];
    productCount: number;
}

const nameSchema = z.string().min(2, 'Name must be at least 2 characters long.');

async function verifyManager(): Promise<boolean> {
    const sessionCookie = (await cookies()).get('session')?.value;
    if (!sessionCookie) return false;
    const user = await verifySession(sessionCookie);
    return user?.role === 'manager';
}

export async function getCategories(): Promise<Category[]> {
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const categoriesCollection = db.collection('categories');

        const categories = await categoriesCollection.find().sort({ name: 1 }).toArray();
        const productCounts = await db.collection('products').aggregate([
            {
                $group: {
                    _id: { category: "$category", subcategory: "$subcategory" },
                    count: { $sum: 1 }
                }
            }
        ]).toArray();

        const countsMap = new Map<string, number>();
        productCounts.forEach(item => {
            if (item._id.category && item._id.subcategory) {
                 countsMap.set(`${item._id.category}-${item._id.subcategory}`, item.count);
            }
        });

        const categoryProductCounts = new Map<string, number>();
         productCounts.forEach(item => {
            if(item._id.category) {
                categoryProductCounts.set(item._id.category, (categoryProductCounts.get(item._id.category) || 0) + item.count);
            }
        });

        return categories.map(c => {
            const subcategoriesWithCount = (c.subcategories || []).map((sub: string | { name: string }) => {
                const subName = typeof sub === 'string' ? sub : sub.name;
                return {
                    name: subName,
                    productCount: countsMap.get(`${c.name}-${subName}`) || 0,
                }
            });

            return {
                _id: c._id.toString(),
                name: c.name,
                subcategories: subcategoriesWithCount,
                productCount: categoryProductCounts.get(c.name) || 0,
            };
        }) as Category[];

    } catch (e) {
        console.error(e);
        return [];
    }
}

export async function createCategory(name: string): Promise<{ success: boolean; error?: string }> {
    if (!(await verifyManager())) {
        return { success: false, error: 'Unauthorized' };
    }
    
    const validated = nameSchema.safeParse(name);
    if (!validated.success) {
        return { success: false, error: validated.error.errors[0].message };
    }
    
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const categoriesCollection = db.collection('categories');
        
        const existingCategory = await categoriesCollection.findOne({ name: { $regex: new RegExp(`^${validated.data}$`, 'i') } });
        if (existingCategory) {
            return { success: false, error: 'A category with this name already exists.' };
        }

        await categoriesCollection.insertOne({
            name: validated.data,
            subcategories: [],
        });
        return { success: true };

    } catch (e) {
        console.error(e);
        return { success: false, error: 'Failed to create category.' };
    }
}


export async function addSubcategory(categoryId: string, name: string): Promise<{ success: boolean; error?: string }> {
    if (!(await verifyManager())) {
        return { success: false, error: 'Unauthorized' };
    }

    const validatedName = nameSchema.safeParse(name);
    if (!validatedName.success) {
        return { success: false, error: validatedName.error.errors[0].message };
    }
     if (!ObjectId.isValid(categoryId)) {
        return { success: false, error: 'Invalid category ID.' };
    }


    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const categoriesCollection = db.collection('categories');

        const category = await categoriesCollection.findOne({ _id: new ObjectId(categoryId) });
        if (!category) {
            return { success: false, error: 'Category not found.' };
        }
        
        const existingSubcategory = category.subcategories.find((sub: string | {name: string}) => {
            const subName = typeof sub === 'string' ? sub : sub.name;
            return subName.toLowerCase() === name.toLowerCase();
        });
        if (existingSubcategory) {
            return { success: false, error: 'This sub-category already exists in this category.' };
        }

        await categoriesCollection.updateOne(
            { _id: new ObjectId(categoryId) },
            { $addToSet: { subcategories: name } }
        );

        return { success: true };

    } catch (e) {
        console.error(e);
        return { success: false, error: 'Failed to add sub-category.' };
    }
}

export async function updateCategory(categoryId: string, newName: string) {
    if (!(await verifyManager())) {
        return { success: false, error: 'Unauthorized' };
    }
    const validatedName = nameSchema.safeParse(newName);
    if (!validatedName.success) {
        return { success: false, error: validatedName.error.errors[0].message };
    }
     if (!ObjectId.isValid(categoryId)) {
        return { success: false, error: 'Invalid category ID.' };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const categories = db.collection('categories');
        const products = db.collection('products');

        const oldCategory = await categories.findOne({ _id: new ObjectId(categoryId) });
        if (!oldCategory) {
            return { success: false, error: 'Category not found.' };
        }
        const oldName = oldCategory.name;

        // Start a session for transaction
        const session = client.startSession();
        await session.withTransaction(async () => {
            // Update the category name
            await categories.updateOne(
                { _id: new ObjectId(categoryId) },
                { $set: { name: newName } },
                { session }
            );

            // Update all products in that category
            await products.updateMany(
                { category: oldName },
                { $set: { category: newName } },
                { session }
            );
        });
        session.endSession();
        
        return { success: true };
    } catch(e) {
        console.error(e);
        return { success: false, error: 'Failed to update category.' };
    }
}

export async function deleteCategory(categoryId: string) {
     if (!(await verifyManager())) {
        return { success: false, error: 'Unauthorized' };
    }
     if (!ObjectId.isValid(categoryId)) {
        return { success: false, error: 'Invalid category ID.' };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');

        // Check if any products are in this category
        const category = await db.collection('categories').findOne({_id: new ObjectId(categoryId)});
        if (!category) {
            return { success: false, error: 'Category not found.' };
        }
        const productCount = await db.collection('products').countDocuments({ category: category.name });
        if (productCount > 0) {
            return { success: false, error: `Cannot delete category. ${productCount} products are still assigned to it.` };
        }

        const result = await db.collection('categories').deleteOne({ _id: new ObjectId(categoryId) });
        if (result.deletedCount === 0) {
            return { success: false, error: 'Category not found.' };
        }

        return { success: true };
    } catch(e) {
        console.error(e);
        return { success: false, error: 'Failed to delete category.' };
    }
}

export async function updateSubcategory(categoryId: string, oldName: string, newName: string) {
    if (!(await verifyManager())) {
        return { success: false, error: 'Unauthorized' };
    }
     const validatedName = nameSchema.safeParse(newName);
    if (!validatedName.success) {
        return { success: false, error: validatedName.error.errors[0].message };
    }
     if (!ObjectId.isValid(categoryId)) {
        return { success: false, error: 'Invalid category ID.' };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const categories = db.collection('categories');
        const products = db.collection('products');
        
        const category = await categories.findOne({ _id: new ObjectId(categoryId) });
        if (!category) {
            return { success: false, error: 'Category not found.' };
        }
        
        // Start a session for transaction
        const session = client.startSession();
        await session.withTransaction(async () => {
             // Update the subcategory in the categories collection
            await categories.updateOne(
                { _id: new ObjectId(categoryId), subcategories: oldName },
                { $set: { "subcategories.$": newName } },
                { session }
            );

            // Update all products with this subcategory
            await products.updateMany(
                { category: category.name, subcategory: oldName },
                { $set: { subcategory: newName } },
                { session }
            );
        });
        session.endSession();
        
        return { success: true };
    } catch(e) {
        console.error(e);
        return { success: false, error: 'Failed to update subcategory.' };
    }
}

export async function deleteSubcategory(categoryId: string, subcategoryName: string) {
    if (!(await verifyManager())) {
        return { success: false, error: 'Unauthorized' };
    }
    if (!ObjectId.isValid(categoryId)) {
        return { success: false, error: 'Invalid category ID.' };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        
        const category = await db.collection('categories').findOne({ _id: new ObjectId(categoryId) });
        if (!category) {
            return { success: false, error: 'Category not found.' };
        }
        
        // Check if any products are using this subcategory
        const productCount = await db.collection('products').countDocuments({ category: category.name, subcategory: subcategoryName });
        if (productCount > 0) {
            return { success: false, error: `Cannot delete sub-category. ${productCount} products are still assigned to it.` };
        }

        const result = await db.collection('categories').updateOne(
            { _id: new ObjectId(categoryId) },
            { $pull: { subcategories: subcategoryName } }
        );
        
        if (result.modifiedCount === 0) {
            return { success: false, error: 'Sub-category not found.' };
        }
        
        return { success: true };
    } catch(e) {
        console.error(e);
        return { success: false, error: 'Failed to delete subcategory.' };
    }
}
