
'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import SalesDashboard from '@/components/sales-dashboard';

export default function AdminDashboardPage() {
    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>Welcome!</CardTitle>
                    <CardDescription>This is your central hub for managing the store.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>From here, you can view sales analytics, manage products, handle customer return requests, and view all orders using the navigation on the left.</p>
                </CardContent>
            </Card>
            <SalesDashboard />
        </div>
    )
}
