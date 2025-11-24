

'use server';

import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verifySession, User } from '@/lib/session';
import { cookies } from 'next/headers';
import { getCart, clearCart } from './user-service';
import type { Address } from './user-service';
import { validateDiscountCode } from './discount-service';

export interface OrderProduct {
    productId: string;
    name: string;
    price: number;
    quantity: number;
    imageUrl: string;
    discountPercentage?: number;
}

export type OrderStatus = 'Pending' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Return Requested' | 'Returned' | 'Return Denied';

export interface Order {
  _id: string;
  userId: string;
  products: OrderProduct[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: Date;
  deliveredAt?: Date;
  shippingAddress: Address;
  paymentMethod: string;
  estimatedDeliveryDate: Date;
  deliveryManPhoneNumber: string;
  returnReason?: string;
  user?: { name: string; email: string; };
  discount?: {
    code: string;
    type: 'percentage' | 'fixed';
    value: number;
    amount: number;
  };
  deliveryStaffId?: string;
  deliveryStaffName?: string;
}


async function getCurrentUser(): Promise<User | null> {
    const sessionCookie = (await cookies()).get('session')?.value;
    if (!sessionCookie) return null;
    return await verifySession(sessionCookie);
}


export async function getOrdersForUser(): Promise<Order[]> {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return [];
        }

        const client = await clientPromise;
        const db = client.db('dlv_db');
        const ordersCollection = db.collection('orders');

        const orders = await ordersCollection
            .find({ userId: new ObjectId(user._id) })
            .sort({ createdAt: -1 })
            .toArray();
        
        return orders.map(order => ({
            ...order,
            _id: order._id.toString(),
            userId: order.userId.toString(),
            products: (order.products || []).map((p: any) => ({...p, productId: p.productId.toString()})),
            shippingAddress: order.shippingAddress ? {
                ...order.shippingAddress,
                _id: order.shippingAddress._id ? order.shippingAddress._id.toString() : undefined,
            } : order.shippingAddress,
        })) as Order[];

    } catch(e) {
        console.error(e);
        return [];
    }
}

export async function getOrderById(orderId: string): Promise<{ success: boolean; data?: Order; error?: string }> {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return { success: false, error: "Authentication required" };
        }
        if (!ObjectId.isValid(orderId)) {
            return { success: false, error: "Invalid order ID format" };
        }

        const client = await clientPromise;
        const db = client.db('dlv_db');
        
        const orderFromDb = await db.collection('orders').findOne({ 
            _id: new ObjectId(orderId), 
            userId: new ObjectId(user._id) 
        });

        if (!orderFromDb) {
            return { success: false, error: "Order not found or access denied" };
        }
        
        const userData = await db.collection('users').findOne({ _id: new ObjectId(user._id) });

        const plainOrder: Order = {
            ...orderFromDb,
            _id: orderFromDb._id.toString(),
            userId: orderFromDb.userId.toString(),
            user: userData ? { name: userData.name, email: userData.email } : undefined,
            products: (orderFromDb.products || []).map((p: any) => ({...p, productId: p.productId.toString(), imageUrl: p.imageUrl || 'https://placehold.co/64x80'})),
             shippingAddress: orderFromDb.shippingAddress ? {
                ...orderFromDb.shippingAddress,
                _id: orderFromDb.shippingAddress._id ? orderFromDb.shippingAddress._id.toString() : undefined,
            } : orderFromDb.shippingAddress,
        };

        return { 
            success: true, 
            data: plainOrder
        };

    } catch (e) {
        console.error(e);
        return { success: false, error: "An unexpected error occurred" };
    }
}


export async function placeOrder(data: { shippingAddressId: string, paymentMethodId: string, discountCode?: string }) {
    const user = await getCurrentUser();
    if (!user) {
        return { success: false, error: "Authentication required." };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');

        const cart = await getCart();
        if (cart.length === 0) {
            return { success: false, error: "Your cart is empty." };
        }
        
        const userData = await db.collection('users').findOne({ _id: new ObjectId(user._id) });
        if (!userData) {
            return { success: false, error: "User not found." };
        }

        const shippingAddress = userData.addresses?.find((a: any) => a._id.toString() === data.shippingAddressId);
        if (!shippingAddress) {
            return { success: false, error: "Invalid shipping address." };
        }
        
        const cleanShippingAddress = {
            ...shippingAddress,
            _id: shippingAddress._id.toString()
        };


        let paymentMethodDescription = 'Cash on Delivery';
        if (data.paymentMethodId !== 'cod') {
            const card = userData.paymentMethods?.find((p: any) => p._id.toString() === data.paymentMethodId);
            if (!card) {
                return { success: false, error: "Invalid payment method." };
            }
            paymentMethodDescription = `${card.cardType} ending in ${card.last4}`;
        }

        const { subtotal, totalAmount, discountDetails } = await (async () => {
            const initialSubtotal = cart.reduce((sum, item) => {
                const price = item.discountPercentage 
                    ? item.price * (1 - item.discountPercentage / 100) 
                    : item.price;
                return sum + price * item.quantity;
            }, 0);

            if (!data.discountCode) {
                return { subtotal: initialSubtotal, totalAmount: initialSubtotal, discountDetails: undefined };
            }

            const discountResult = await validateDiscountCode(data.discountCode);
            if (!discountResult.success || !discountResult.data) {
                return { subtotal: initialSubtotal, totalAmount: initialSubtotal, discountDetails: undefined };
            }
            
            const discount = discountResult.data;
            let totalDiscountAmount = 0;

            if (discount.discountType === 'percentage') {
                const applicableItemsSubtotal = cart.reduce((sum, item) => {
                    const isApplicable = 
                        !discount.category || 
                        (item.category === discount.category && !discount.subcategory) ||
                        (item.category === discount.category && item.subcategory === discount.subcategory);
                    
                    if (isApplicable) {
                        const price = item.discountPercentage
                            ? item.price * (1 - item.discountPercentage / 100)
                            : item.price;
                        return sum + price * item.quantity;
                    }
                    return sum;
                }, 0);

                totalDiscountAmount = (applicableItemsSubtotal * discount.discountValue) / 100;
            } else { // fixed amount
                totalDiscountAmount = discount.discountValue;
            }

            const finalTotal = Math.max(0, initialSubtotal - totalDiscountAmount);
            
            return {
                subtotal: initialSubtotal,
                totalAmount: finalTotal,
                discountDetails: {
                    code: discount.code,
                    type: discount.discountType,
                    value: discount.discountValue,
                    amount: initialSubtotal - finalTotal,
                }
            };
        })();

        const orderProducts = cart.map(item => ({
            productId: new ObjectId(item._id),
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            imageUrl: (item.imageUrls && item.imageUrls[0]) || 'https://placehold.co/64x80',
            discountPercentage: item.discountPercentage,
            category: item.category,
            subcategory: item.subcategory,
        }));
        
        const createdAt = new Date();
        const estimatedDeliveryDate = new Date(createdAt);
        estimatedDeliveryDate.setDate(createdAt.getDate() + 3); // Set delivery for 3 days from now

        const newOrder = {
            userId: new ObjectId(user._id),
            products: orderProducts,
            subtotal: subtotal,
            discount: discountDetails,
            totalAmount: totalAmount,
            status: 'Pending' as OrderStatus,
            shippingAddress: cleanShippingAddress,
            paymentMethod: paymentMethodDescription,
            createdAt,
            estimatedDeliveryDate,
            deliveryManPhoneNumber: '+1234567890', // Placeholder phone number
            deliveryStaffId: null,
            deliveryStaffName: null,
        };

        const result = await db.collection('orders').insertOne(newOrder as any);
        const orderId = result.insertedId.toString();

        // If order placement is successful, clear the cart
        await clearCart();
         if (data.discountCode) {
            await db.collection('discounts').updateOne({ code: data.discountCode }, { $inc: { timesUsed: 1 } });
        }


        return { success: true, orderId };

    } catch (e) {
        console.error("Order placement failed:", e);
        return { success: false, error: "An unexpected error occurred while placing your order." };
    }
}

export async function requestReturn(orderId: string, reason: string): Promise<{ success: boolean; error?: string }> {
    const user = await getCurrentUser();
    if (!user) {
        return { success: false, error: 'Authentication required.' };
    }
    
    if (!reason || reason.trim().length < 10) {
        return { success: false, error: 'A detailed reason is required for the return request.'}
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const ordersCollection = db.collection('orders');

        const order = await ordersCollection.findOne({ _id: new ObjectId(orderId), userId: new ObjectId(user._id) });

        if (!order) {
            return { success: false, error: 'Order not found.' };
        }

        if (order.status !== 'Delivered') {
            return { success: false, error: 'Can only request return for delivered orders.' };
        }
        
        const deliveredDate = order.deliveredAt ? new Date(order.deliveredAt) : null;
        if (!deliveredDate) {
             return { success: false, error: 'Order delivery date is not set.' };
        }

        const isReturnable = new Date() < new Date(deliveredDate.getTime() + 7 * 24 * 60 * 60 * 1000);
        if (!isReturnable) {
            return { success: false, error: 'The 7-day return window has passed.' };
        }

        const result = await ordersCollection.updateOne(
            { _id: new ObjectId(orderId) },
            { $set: { status: 'Return Requested', returnReason: reason } }
        );

        if (result.modifiedCount === 0) {
            return { success: false, error: 'Failed to update order status.' };
        }

        return { success: true };

    } catch (e) {
        console.error(e);
        return { success: false, error: 'An unexpected error occurred.' };
    }
}


// Manager-specific functions
async function verifyAdminOrManager(): Promise<User | null> {
    const user = await getCurrentUser();
    if (user && (user.role === 'admin' || user.role === 'manager')) {
        return user;
    }
    return null;
}

export async function getAllOrders(): Promise<Order[]> {
    if (!(await verifyAdminOrManager())) {
        return [];
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const orders = await db.collection('orders').aggregate([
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
                $unwind: { path: '$user', preserveNullAndEmptyArrays: true }
            },
            {
                $project: {
                    'user.password': 0, // Exclude sensitive fields
                }
            }
        ]).toArray();

        return orders.map(order => ({
            ...order,
            _id: order._id.toString(),
            userId: order.userId.toString(),
            user: order.user ? {
                ...order.user,
                _id: order.user._id.toString(),
            } : { name: 'Guest', email: '' },
            products: (order.products || []).map((p: any) => ({...p, productId: p.productId.toString()})),
            shippingAddress: order.shippingAddress ? {
                ...order.shippingAddress,
                _id: order.shippingAddress._id ? order.shippingAddress._id.toString() : undefined,
            } : order.shippingAddress,
        })) as Order[];
    } catch(e) {
        console.error(e);
        return [];
    }
}

export async function getManagerOrderById(orderId: string): Promise<{ success: boolean; data?: Order; error?: string }> {
    if (!(await verifyAdminOrManager())) {
        return { success: false, error: 'Unauthorized' };
    }
     if (!ObjectId.isValid(orderId)) {
        return { success: false, error: "Invalid order ID format" };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        
        const order = await db.collection('orders').aggregate([
            { $match: { _id: new ObjectId(orderId) } },
            {
                $lookup: {
                    from: 'users',
                    localField: 'userId',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            {
                $unwind: { path: '$user', preserveNullAndEmptyArrays: true }
            },
            {
                $project: {
                    'user.password': 0, // Exclude sensitive fields
                }
            }
        ]).next();

        if (!order) {
            return { success: false, error: "Order not found" };
        }
        
        const plainOrder: Order = {
            ...order,
            _id: order._id.toString(),
            userId: order.userId.toString(),
            user: order.user ? {
                ...order.user,
                _id: order.user._id.toString(),
            } : { name: 'Guest', email: '' },
            products: (order.products || []).map((p: any) => ({
                ...p, 
                productId: p.productId.toString(),
                imageUrl: p.imageUrl || 'https://placehold.co/64x64',
            })),
             shippingAddress: order.shippingAddress ? {
                ...order.shippingAddress,
                _id: order.shippingAddress._id ? order.shippingAddress._id.toString() : undefined,
            } : order.shippingAddress,
        };

        return { success: true, data: plainOrder };

    } catch (e) {
        console.error(e);
        return { success: false, error: "An unexpected error occurred" };
    }
}


export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<{ success: boolean, error?: string }> {
    const user = await getCurrentUser();
    if (!user || !['admin', 'manager', 'delivery_staff'].includes(user.role)) {
        return { success: false, error: 'Unauthorized' };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        
        const updatePayload: { status: OrderStatus, deliveredAt?: Date } = { status };
        if (status === 'Delivered') {
            updatePayload.deliveredAt = new Date();
        }

        const result = await db.collection('orders').updateOne(
            { _id: new ObjectId(orderId) },
            { $set: updatePayload }
        );

        if (result.modifiedCount === 0) {
            return { success: false, error: 'Order not found or status is already the same.' };
        }
        return { success: true };
    } catch(e) {
        console.error(e);
        return { success: false, error: 'Database error.' };
    }
}


export async function getReturnRequests(): Promise<Order[]> {
    if (!(await verifyAdminOrManager())) {
        return [];
    }
    
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const orders = await db.collection('orders').find({ status: 'Return Requested' }).sort({ createdAt: -1 }).toArray();

        return orders.map(order => ({
            ...order,
            _id: order._id.toString(),
            userId: order.userId.toString(),
            products: (order.products || []).map((p: any) => ({...p, productId: p.productId.toString()})),
            shippingAddress: order.shippingAddress ? {
                ...order.shippingAddress,
                _id: order.shippingAddress._id ? order.shippingAddress._id.toString() : undefined,
            } : order.shippingAddress,
        })) as Order[];
    } catch(e) {
        console.error(e);
        return [];
    }
}

async function updateReturnStatus(orderId: string, newStatus: 'Returned' | 'Return Denied'): Promise<{ success: boolean, error?: string }> {
     if (!(await verifyAdminOrManager())) {
        return { success: false, error: 'Unauthorized' };
    }
    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const result = await db.collection('orders').updateOne(
            { _id: new ObjectId(orderId), status: 'Return Requested' },
            { $set: { status: newStatus } }
        );

        if (result.modifiedCount === 0) {
            return { success: false, error: 'Order not found or status is not "Return Requested".' };
        }
        // Here you would trigger a refund process if newStatus is 'Returned'
        return { success: true };
    } catch(e) {
        console.error(e);
        return { success: false, error: 'Database error' };
    }
}

export async function approveReturn(orderId: string) {
    return updateReturnStatus(orderId, 'Returned');
}

export async function denyReturn(orderId: string) {
    return updateReturnStatus(orderId, 'Return Denied');
}


// Delivery Staff Functions
export async function assignDeliveryStaff(orderId: string, staffId: string): Promise<{ success: boolean, error?: string, data?: User }> {
    if (!(await verifyAdminOrManager())) {
        return { success: false, error: 'Unauthorized' };
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');

        const staff = await db.collection('users').findOne({ _id: new ObjectId(staffId), role: 'delivery_staff' });
        if (!staff) {
            return { success: false, error: 'Delivery staff not found.' };
        }

        const result = await db.collection('orders').updateOne(
            { _id: new ObjectId(orderId) },
            { $set: { deliveryStaffId: new ObjectId(staffId), deliveryStaffName: staff.name } }
        );

        if (result.modifiedCount === 0) {
            return { success: false, error: 'Failed to assign delivery staff.' };
        }
        
        return { success: true, data: { ...staff, _id: staff._id.toString() } as User };
    } catch (e) {
        console.error(e);
        return { success: false, error: 'Database error.' };
    }
}

export async function getOrdersForDeliveryStaff(): Promise<Order[]> {
    const user = await getCurrentUser();
    if (!user || user.role !== 'delivery_staff') {
        return [];
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');

        const orders = await db.collection('orders').aggregate([
            { $match: { deliveryStaffId: new ObjectId(user._id) } },
            { $sort: { createdAt: -1 } },
            { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' }},
            { $unwind: { path: '$user', preserveNullAndEmptyArrays: true }},
            { $project: { 'user.password': 0 } }
        ]).toArray();
        
        return orders.map(order => ({
            ...order,
            _id: order._id.toString(),
            userId: order.userId.toString(),
             user: order.user ? {
                ...order.user,
                _id: order.user._id.toString(),
            } : { name: 'Guest', email: '' },
             products: (order.products || []).map((p: any) => ({...p, productId: p.productId.toString()})),
            shippingAddress: order.shippingAddress ? {
                ...order.shippingAddress,
                _id: order.shippingAddress._id ? order.shippingAddress._id.toString() : undefined,
            } : order.shippingAddress,
        })) as Order[];

    } catch (e) {
        console.error(e);
        return [];
    }
}
