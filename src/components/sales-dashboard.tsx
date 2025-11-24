

'use client';

import { useState, useEffect } from 'react';
import { DollarSign, ShoppingBag, RefreshCw, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getAnalyticsAction } from '@/app/actions';
import type { AnalyticsData } from '@/services/analytics-service';
import SalesChart from './sales-chart';
import { Skeleton } from './ui/skeleton';
import Link from 'next/link';
import { cn } from '@/lib/utils';

function StatCard({ title, value, icon: Icon, isLoading, href, className }: { title: string, value: string | number, icon: React.ElementType, isLoading: boolean, href?: string, className?: string }) {
    const cardContent = (
         <Card className={cn("transition-all", href && "hover:bg-muted/50", className)}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
            </CardContent>
        </Card>
    );

    if (isLoading) {
        return (
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{title}</CardTitle>
                    <Skeleton className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-8 w-24" />
                </CardContent>
            </Card>
        )
    }

    if (href) {
        return <Link href={href} className="block">{cardContent}</Link>;
    }

    return cardContent;
}


export default function SalesDashboard() {
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadAnalytics() {
            setLoading(true);
            const data = await getAnalyticsAction();
            setAnalytics(data);
            setLoading(false);
        }
        loadAnalytics();
    }, []);

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
                <StatCard
                    title="Total Revenue"
                    value={loading || !analytics ? '' : `$${analytics.totalRevenue.toFixed(2)}`}
                    icon={DollarSign}
                    isLoading={loading}
                />
                <StatCard
                    title="Total Orders"
                    value={loading || !analytics ? '' : analytics.totalOrders}
                    icon={ShoppingBag}
                    isLoading={loading}
                    href="/admin/orders"
                />
                <StatCard
                    title="Total Returns"
                    value={loading || !analytics ? '' : analytics.totalReturns}
                    icon={RefreshCw}
                    isLoading={loading}
                />
            </div>
            {loading ? (
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-1/3" />
                        <Skeleton className="h-4 w-1/2" />
                    </CardHeader>
                    <CardContent>
                         <Skeleton className="h-[250px] w-full" />
                    </CardContent>
                </Card>
            ) : analytics && (
                <SalesChart data={analytics.dailySales} />
            )}
        </div>
    );
}
