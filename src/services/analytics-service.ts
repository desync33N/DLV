
'use server';

import clientPromise from '@/lib/mongodb';
import { verifySession, User } from '@/lib/session';
import { cookies } from 'next/headers';
import { subDays, format, startOfDay, endOfDay } from 'date-fns';
import { Order } from './order-service';

export interface AnalyticsData {
    totalRevenue: number;
    totalOrders: number;
    totalReturns: number;
    dailySales: { date: string; sales: number }[];
}

export interface ReportData {
    startDate: string;
    endDate: string;
    totalRevenue: number;
    totalOrders: number;
    orders: Order[];
}

async function verifyAdminOrManager(): Promise<User | null> {
    const sessionCookie = (await cookies()).get('session')?.value;
    if (!sessionCookie) return null;
    const user = await verifySession(sessionCookie);
    if (user && (user.role === 'admin' || user.role === 'manager')) {
        return user;
    }
    return null;
}

async function verifyAdmin(): Promise<boolean> {
    const sessionCookie = (await cookies()).get('session')?.value;
    if (!sessionCookie) return false;
    const user = await verifySession(sessionCookie);
    return user?.role === 'admin';
}


export async function getAnalytics(): Promise<AnalyticsData | null> {
    if (!(await verifyAdminOrManager())) {
        return null;
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const ordersCollection = db.collection('orders');

        // Get total revenue from non-returned orders
        const revenueResult = await ordersCollection.aggregate([
            { $match: { status: { $nin: ['Returned', 'Cancelled'] } } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]).toArray();
        const totalRevenue = revenueResult.length > 0 ? revenueResult[0].total : 0;
        
        // Get total orders
        const totalOrders = await ordersCollection.countDocuments();
        
        // Get total returns
        const totalReturns = await ordersCollection.countDocuments({ status: 'Returned' });
        
        // Get daily sales for the last 30 days
        const thirtyDaysAgo = subDays(new Date(), 30);
        const dailySalesResult = await ordersCollection.aggregate([
            { $match: { 
                createdAt: { $gte: thirtyDaysAgo },
                status: { $nin: ['Returned', 'Cancelled'] }
            }},
            { $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                total: { $sum: '$totalAmount' }
            }},
            { $sort: { _id: 1 } }
        ]).toArray();

        // Create a map for quick lookups
        const salesMap = new Map(dailySalesResult.map(item => [item._id, item.total]));

        // Fill in missing days with 0 sales
        const dailySales = Array.from({ length: 30 }).map((_, i) => {
            const date = subDays(new Date(), i);
            const dateString = format(date, 'yyyy-MM-dd');
            return {
                date: dateString,
                sales: salesMap.get(dateString) || 0,
            };
        }).reverse(); // Reverse to have the most recent date last

        return {
            totalRevenue,
            totalOrders,
            totalReturns,
            dailySales,
        };

    } catch (error) {
        console.error("Failed to fetch analytics data:", error);
        return null;
    }
}


export async function generateReport(startDate: Date, endDate: Date): Promise<ReportData | null> {
    if (!(await verifyAdmin())) {
        return null;
    }

    try {
        const client = await clientPromise;
        const db = client.db('dlv_db');
        const ordersCollection = db.collection('orders');

        const start = startOfDay(startDate);
        const end = endOfDay(endDate);

        const orders = await ordersCollection.find({
            createdAt: { $gte: start, $lte: end },
            status: { $nin: ['Cancelled'] }
        }).sort({ createdAt: -1 }).toArray();

        let totalRevenue = 0;
        let totalOrders = 0;

        orders.forEach(order => {
            if (order.status !== 'Returned') {
                totalRevenue += order.totalAmount;
            }
            totalOrders++;
        });

        const reportOrders: Order[] = orders.map(order => ({
            ...order,
            _id: order._id.toString(),
            userId: order.userId.toString(),
            products: (order.products || []).map((p: any) => ({...p, productId: p.productId.toString()})),
        })) as Order[];

        return {
            startDate: format(start, 'yyyy-MM-dd'),
            endDate: format(end, 'yyyy-MM-dd'),
            totalRevenue,
            totalOrders,
            orders: reportOrders,
        };

    } catch (error) {
        console.error("Failed to generate report:", error);
        return null;
    }
}
