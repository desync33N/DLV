

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Truck, Home, User, LogOut } from 'lucide-react';

import Header from '@/components/header';
import Footer from '@/components/footer';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function DeliveryLayout({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();
    const router = useRouter();

    if (loading) {
        return (
            <div className="flex flex-col min-h-screen">
                <Header className="print:hidden" />
                <main className="flex-grow flex items-center justify-center">
                    <Loader2 className="h-12 w-12 animate-spin" />
                </main>
                <Footer className="print:hidden" />
            </div>
        );
    }

    if (!user || user.role !== 'delivery_staff') {
         return (
            <div className="flex flex-col min-h-screen">
                <Header className="print:hidden" />
                <main className="flex-grow flex items-center justify-center">
                    <div className="text-center">
                        <h1 className="text-2xl font-bold">Access Denied</h1>
                        <p className="mt-4 text-muted-foreground">You do not have permission to view this page.</p>
                        <Button asChild className="mt-6">
                            <Link href="/">Go to Homepage</Link>
                        </Button>
                    </div>
                </main>
                <Footer className="print:hidden" />
            </div>
        )
    }

    return (
        <div className="flex flex-col min-h-screen">
            <Header className="print:hidden" />
            <div className="flex-grow container mx-auto px-4 py-12">
                <div className="flex items-center gap-4 mb-8">
                    <Truck className="h-10 w-10 text-primary" />
                    <h1 className="font-headline text-4xl font-bold">Delivery Dashboard</h1>
                </div>
                <main>
                    {children}
                </main>
            </div>
            <Footer className="print:hidden" />
        </div>
    );
}

// Minimal router mock for compile-time
const useRouter = () => ({
    replace: (path: string) => {},
});
