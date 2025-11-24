
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Shield, Home, Package, ShoppingCart, RefreshCw, HelpCircle, Ticket, Megaphone, Users, Settings, FileText, Newspaper } from 'lucide-react';

import Header from '@/components/header';
import Footer from '@/components/footer';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

const navItems = [
    { href: '/admin/dashboard', label: 'Dashboard', icon: Home, roles: ['admin', 'manager'] },
    { href: '/admin/orders', label: 'Orders', icon: ShoppingCart, roles: ['admin', 'manager'] },
    { href: '/admin/products', label: 'Products', icon: Package, roles: ['admin', 'manager'] },
    { href: '/admin/returns', label: 'Returns', icon: RefreshCw, roles: ['admin', 'manager'] },
    { href: '/admin/qanda', label: 'Q&A', icon: HelpCircle, roles: ['admin', 'manager'] },
    { href: '/admin/discounts', label: 'Discounts', icon: Ticket, roles: ['admin', 'manager'] },
    { href: '/admin/promotions', label: 'Promotions', icon: Megaphone, roles: ['admin', 'manager'] },
    { href: '/admin/blog', label: 'Blog', icon: Newspaper, roles: ['admin'] },
    { href: '/admin/users', label: 'Users', icon: Users, roles: ['admin'] },
    { href: '/admin/settings', label: 'Settings', icon: Settings, roles: ['admin'] },
    { href: '/admin/reports', label: 'Reports', icon: FileText, roles: ['admin'] },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const { user, loading } = useAuth();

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

    if (!user || !['admin', 'manager'].includes(user.role)) {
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

    const accessibleNavItems = navItems.filter(item => item.roles.includes(user.role));
    const roleName = user.role.charAt(0).toUpperCase() + user.role.slice(1);

    return (
        <div className="flex flex-col min-h-screen">
            <Header className="print:hidden" />
            <div className="flex-grow container mx-auto px-4 py-12">
                <div className="flex items-center gap-4 mb-8 print:hidden">
                    <Shield className="h-10 w-10 text-primary" />
                    <h1 className="font-headline text-4xl font-bold">{roleName} Dashboard</h1>
                </div>
                <div className="grid md:grid-cols-4 gap-8 items-start">
                    <aside className="md:col-span-1 sticky top-24 print:hidden">
                        <nav className="flex flex-col space-y-2">
                            {accessibleNavItems.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={cn(
                                        'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
                                        pathname === item.href && 'bg-muted text-primary'
                                    )}
                                >
                                    <item.icon className="h-4 w-4" />
                                    {item.label}
                                </Link>
                            ))}
                        </nav>
                    </aside>
                    <main className="md:col-span-3">
                        {children}
                    </main>
                </div>
            </div>
            <Footer className="print:hidden" />
        </div>
    );
}
