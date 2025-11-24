

'use server';

import clientPromise from '@/lib/mongodb';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { ObjectId } from 'mongodb';
import { createSession, verifySession, User } from '@/lib/session';
import { logout as performLogout } from './auth-service';
import { revalidatePath } from 'next/cache';
import type { Product } from './product-service';

export type { User } from '@/lib/session';

export interface Address {
    _id?: string;
    street: string;
    upazila: string;
    city: string;
    zipCode: string;
    country: string;
    isDefault?: boolean;
}

export interface PaymentMethod {
    _id?: string;
    cardholderName: string;
    last4: string;
    expiryDate: string;
    cardType: string;
    isDefault?: boolean;
}

export interface CartItem {
    productId: ObjectId;
    quantity: number;
}

const profileSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6),
});

async function getCurrentUser(): Promise<User | null> {
    const sessionCookie = (await cookies()).get('session')?.value;
    if (!sessionCookie) return null;
    return await verifySession(sessionCookie);
}


export async function updateProfile(data: z.infer<typeof profileSchema>) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return { success: false, error: 'Authentication required.' };
        }

        const validatedData = profileSchema.safeParse(data);
        if (!validatedData.success) {
            return { success: false, error: 'Invalid data.' };
        }

        const { name, email } = validatedData.data;

        const client = await clientPromise;
        const db = client.db("dlv_db");

        // Check if the new email is already taken by another user
        if (email !== user.email) {
            const existingUser = await db.collection("users").findOne({ email });
            if (existingUser) {
                return { success: false, error: "Email is already in use." };
            }
        }
        
        const result = await db.collection("users").updateOne(
            { _id: new ObjectId(user._id) },
            { $set: { name, email } }
        );

        if (result.modifiedCount === 0) {
            // It's possible no fields were actually changed, which isn't an error.
            // We still re-create the session to be safe.
        }

        // Re-create session with updated user info
        const updatedUser = { ...user, name, email };
        await createSession(updatedUser);

        return { success: true };
    } catch (e) {
        console.error(e);
        return { success: false, error: 'An unexpected error occurred.' };
    }
}

export async function changePassword(data: z.infer<typeof passwordSchema>) {
     try {
        const user = await getCurrentUser();
        if (!user) {
            return { success: false, error: 'Authentication required.' };
        }

        const validatedData = passwordSchema.safeParse(data);
        if (!validatedData.success) {
            return { success: false, error: 'Invalid data.' };
        }
        const { currentPassword, newPassword } = validatedData.data;

        const client = await clientPromise;
        const db = client.db("dlv_db");

        const userData = await db.collection("users").findOne({ _id: new ObjectId(user._id) });
        if (!userData) {
            return { success: false, error: "User not found." };
        }

        const isPasswordValid = await bcrypt.compare(currentPassword, userData.password);
        if (!isPasswordValid) {
            return { success: false, error: "Incorrect current password." };
        }

        const newHashedPassword = await bcrypt.hash(newPassword, 10);

        await db.collection("users").updateOne(
            { _id: new ObjectId(user._id) },
            { $set: { password: newHashedPassword } }
        );

        return { success: true };
    } catch (e) {
        console.error(e);
        return { success: false, error: 'An unexpected error occurred.' };
    }
}

export async function deleteAccount() {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return { success: false, error: 'Authentication required.' };
        }

        const client = await clientPromise;
        const db = client.db("dlv_db");

        await db.collection("users").deleteOne({ _id: new ObjectId(user._id) });
        // Optional: also delete related data like reviews, orders etc.

        await performLogout();

        return { success: true };
    } catch (e) {
        console.error(e);
        return { success: false, error: 'An unexpected error occurred.' };
    }
}

export async function getAddresses(): Promise<Address[]> {
    const user = await getCurrentUser();
    if (!user) return [];

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const userData = await db.collection("users").findOne({ _id: new ObjectId(user._id) });
    const addresses = userData?.addresses || [];
    return addresses.map((addr: any) => ({ ...addr, _id: addr._id.toString() }));
}


export async function addAddress(address: Omit<Address, '_id'>) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");
    
    const newAddress = { ...address, _id: new ObjectId() };

    // If the new address is default, unset other defaults
    if (newAddress.isDefault) {
        await usersCollection.updateOne(
            { _id: new ObjectId(user._id), addresses: { $exists: true } },
            { $set: { "addresses.$[].isDefault": false } }
        );
    }
    
    await usersCollection.updateOne(
        { _id: new ObjectId(user._id) },
        { $push: { addresses: newAddress } },
        { upsert: true }
    );
    
    // if this is the only address, make it default
    const userData = await usersCollection.findOne({ _id: new ObjectId(user._id) });
    if(userData?.addresses?.length === 1) {
        await setDefaultAddress(newAddress._id.toString());
    }


    return { success: true };
}


export async function updateAddress(address: Address) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };
    
    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");
    
    const { _id, ...addressData } = address;

    // If updating to be the default, unset other defaults first
    if (address.isDefault) {
         await usersCollection.updateOne(
            { _id: new ObjectId(user._id), "addresses._id": { $ne: new ObjectId(_id!) } },
            { $set: { "addresses.$[elem].isDefault": false } },
            { arrayFilters: [{ "elem.isDefault": true }] }
        );
    }


    const result = await usersCollection.updateOne(
        { _id: new ObjectId(user._id), "addresses._id": new ObjectId(_id!) },
        { $set: { "addresses.$": { ...addressData, _id: new ObjectId(_id!) } } }
    );
    
    if (result.modifiedCount === 0 && result.matchedCount === 0) {
        return { success: false, error: 'Could not find address to update.' };
    }

    return { success: true };
}

export async function deleteAddress(addressId: string) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");

    await usersCollection.updateOne(
        { _id: new ObjectId(user._id) },
        { $pull: { addresses: { _id: new ObjectId(addressId) } } }
    );
    
    return { success: true };
}

export async function setDefaultAddress(addressId: string) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };
    
    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");

    // Unset current default
    await usersCollection.updateOne(
        { _id: new ObjectId(user._id), "addresses.isDefault": true },
        { $set: { "addresses.$.isDefault": false } }
    );
    
    // Set new default
    await usersCollection.updateOne(
        { _id: new ObjectId(user._id), "addresses._id": new ObjectId(addressId) },
        { $set: { "addresses.$.isDefault": true } }
    );
    
    return { success: true };
}


// Payment Methods
function getCardType(cardNumber: string): string {
    if (/^4/.test(cardNumber)) return 'Visa';
    if (/^5[1-5]/.test(cardNumber)) return 'Mastercard';
    if (/^3[47]/.test(cardNumber)) return 'American Express';
    return 'Unknown';
}

export async function getPaymentMethods(): Promise<PaymentMethod[]> {
    const user = await getCurrentUser();
    if (!user) return [];

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const userData = await db.collection("users").findOne({ _id: new ObjectId(user._id) });
    const methods = userData?.paymentMethods || [];
    
    const defaultMethodId = userData?.defaultPaymentMethod;

    return methods.map((method: any) => ({ 
        ...method, 
        _id: method._id.toString(),
        isDefault: method._id.toString() === defaultMethodId
    }));
}

export async function addPaymentMethod(method: { cardholderName: string, cardNumber: string, expiryDate: string, isDefault?: boolean }) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");

    const newMethod = {
        _id: new ObjectId(),
        cardholderName: method.cardholderName,
        last4: method.cardNumber.slice(-4),
        expiryDate: method.expiryDate,
        cardType: getCardType(method.cardNumber),
    };
    
    await usersCollection.updateOne(
        { _id: new ObjectId(user._id) },
        { $push: { paymentMethods: newMethod } },
        { upsert: true }
    );
    
    // If isDefault is true or if it's the first card being added, set it as default
    const userData = await usersCollection.findOne({ _id: new ObjectId(user._id) });
    if (method.isDefault || (userData?.paymentMethods?.length || 0) === 1) {
        await setDefaultPaymentMethod(newMethod._id.toHexString());
    }

    return { success: true };
}

export async function deletePaymentMethod(methodId: string) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };

    const client = await clientPromise;
    const db = client.db("dlv_db");
    
    const userDataBefore = await db.collection("users").findOne({ _id: new ObjectId(user._id) });

    await db.collection("users").updateOne(
        { _id: new ObjectId(user._id) },
        { $pull: { paymentMethods: { _id: new ObjectId(methodId) } } }
    );

     // If the deleted method was the default, set COD as the new default
    if (userDataBefore?.defaultPaymentMethod === methodId) {
        await db.collection("users").updateOne(
            { _id: new ObjectId(user._id) },
            { $set: { defaultPaymentMethod: 'cod' } }
        );
    }

    return { success: true };
}

export async function setDefaultPaymentMethod(methodId: string) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };
    
    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");

    await usersCollection.updateOne(
        { _id: new ObjectId(user._id) },
        { $set: { defaultPaymentMethod: methodId } },
        { upsert: true }
    );
    
    return { success: true };
}

export async function getDefaultPaymentMethod(): Promise<string | null> {
    const user = await getCurrentUser();
    if (!user) return null;
    
    const client = await clientPromise;
    const db = client.db("dlv_db");
    const userData = await db.collection("users").findOne({ _id: new ObjectId(user._id) });

    return userData?.defaultPaymentMethod || 'cod';
}

// Cart Methods
export async function getCart() {
    const user = await getCurrentUser();
    if (!user) return [];

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const userData = await db.collection("users").findOne({ _id: new ObjectId(user._id) });
    const cartItems: CartItem[] = userData?.cart || [];
    
    if (cartItems.length === 0) return [];
    
    const productIds = cartItems.map(item => item.productId);
    const products = await db.collection('products').find({ _id: { $in: productIds } }).toArray();

    const cartWithFullProducts = cartItems.map(item => {
        const product = products.find(p => p._id.equals(item.productId));
        if (!product) return null;
        return {
            ...product,
            _id: product._id.toString(),
            quantity: item.quantity,
        };
    }).filter(item => item !== null);

    return cartWithFullProducts as (Product & { quantity: number })[];
}

export async function addToCart(productId: string) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");

    const existingCartItem = await usersCollection.findOne({ 
        _id: new ObjectId(user._id),
        'cart.productId': new ObjectId(productId),
     });

    if (existingCartItem) {
        await usersCollection.updateOne(
            { _id: new ObjectId(user._id), 'cart.productId': new ObjectId(productId) },
            { $inc: { 'cart.$.quantity': 1 } }
        );
    } else {
         await usersCollection.updateOne(
            { _id: new ObjectId(user._id) },
            { $push: { cart: { productId: new ObjectId(productId), quantity: 1 } } },
            { upsert: true } // Creates the cart array if it doesn't exist
        );
    }

    return { success: true };
}

export async function removeFromCart(productId: string) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");

    await usersCollection.updateOne(
        { _id: new ObjectId(user._id) },
        { $pull: { cart: { productId: new ObjectId(productId) } } }
    );

    return { success: true };
}

export async function updateCartItemQuantity(productId: string, quantity: number) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };

    if (quantity < 1) {
        return removeFromCart(productId);
    }

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");

    await usersCollection.updateOne(
        { _id: new ObjectId(user._id), 'cart.productId': new ObjectId(productId) },
        { $set: { 'cart.$.quantity': quantity } }
    );
    
    return { success: true };
}

export async function clearCart() {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");

    await usersCollection.updateOne(
        { _id: new ObjectId(user._id) },
        { $set: { cart: [] } }
    );

    return { success: true };
}

// Wishlist Methods
export async function getWishlist(): Promise<Product[]> {
    const user = await getCurrentUser();
    if (!user) return [];

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const userData = await db.collection("users").findOne({ _id: new ObjectId(user._id) });
    const wishlistProductIds: ObjectId[] = userData?.wishlist || [];

    if (wishlistProductIds.length === 0) return [];
    
    const products = await db.collection('products').find({ _id: { $in: wishlistProductIds } }).toArray();

    return products.map(product => ({
        ...product,
        _id: product._id.toString(),
        imageUrls: product.imageUrls || [product.imageUrl], // For backward compatibility
    })) as Product[];
}

export async function addToWishlist(productId: string) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");

    await usersCollection.updateOne(
        { _id: new ObjectId(user._id) },
        { $addToSet: { wishlist: new ObjectId(productId) } },
        { upsert: true }
    );
    return { success: true };
}

export async function removeFromWishlist(productId: string) {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: 'Authentication required.' };

    const client = await clientPromise;
    const db = client.db("dlv_db");
    const usersCollection = db.collection("users");

    await usersCollection.updateOne(
        { _id: new ObjectId(user._id) },
        { $pull: { wishlist: new ObjectId(productId) } }
    );
    return { success: true };
}

// Admin-only functions
async function verifyAdmin(): Promise<User | null> {
    const user = await getCurrentUser();
    if (user?.role === 'admin') {
        return user;
    }
    return null;
}

export async function getAllUsers() {
    const admin = await verifyAdmin();
    if (!admin) return [];

    try {
        const client = await clientPromise;
        const db = client.db("dlv_db");
        const users = await db.collection('users').find({}, { projection: { password: 0 }}).sort({ createdAt: -1 }).toArray();

        return users.map(u => ({...u, _id: u._id.toString()})) as User[];
    } catch(e) {
        console.error(e);
        return [];
    }
}

export async function updateUserRole(userId: string, role: 'customer' | 'manager' | 'admin' | 'delivery_staff') {
    const admin = await verifyAdmin();
    if (!admin) {
        return { success: false, error: 'Unauthorized: Admins only.'};
    }
    if (admin._id === userId) {
        return { success: false, error: 'Admins cannot change their own role.' };
    }

    try {
        const client = await clientPromise;
        const db = client.db("dlv_db");

        const userToUpdate = await db.collection('users').findOne({ _id: new ObjectId(userId) });
        if (!userToUpdate) {
            return { success: false, error: 'User not found.' };
        }
        if (userToUpdate.role === 'admin') {
            return { success: false, error: 'Cannot change the role of another admin.' };
        }

        const result = await db.collection('users').updateOne(
            { _id: new ObjectId(userId) },
            { $set: { role } }
        );

        if (result.modifiedCount === 0) {
            return { success: false, error: 'Failed to update role or role is already set.' };
        }

        return { success: true };
    } catch (e) {
        console.error(e);
        return { success: false, error: 'An unexpected database error occurred.' };
    }
}

export async function getDeliveryStaff() {
    const user = await getCurrentUser();
    if (!user || !['admin', 'manager'].includes(user.role)) {
        return [];
    }
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const staff = await db.collection('users').find({ role: 'delivery_staff' }, { projection: { password: 0 }}).toArray();
        return staff.map(s => ({...s, _id: s._id.toString()}));
    } catch (e) {
        console.error(e);
        return [];
    }
}
