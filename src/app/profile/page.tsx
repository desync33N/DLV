

'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Header from "@/components/header"
import Footer from "@/components/footer"
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import ProfileInformationForm from "@/components/profile-information-form";
import ChangePasswordForm from "@/components/change-password-form";
import DeleteAccountSection from "@/components/delete-account-section";
import AddressManager from "@/components/address-manager";
import OrderHistory from "@/components/order-history";
import PaymentMethodManager from "@/components/payment-method-manager";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ProfilePage() {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && user) {
            if (user.role === 'admin' || user.role === 'manager') {
                router.replace('/admin/dashboard');
            } else if (user.role === 'delivery_staff') {
                router.replace('/delivery/dashboard');
            }
        }
    }, [user, loading, router]);

    if (loading || (user && (user.role === 'admin' || user.role === 'manager' || user.role === 'delivery_staff'))) {
        return (
            <div className="flex flex-col min-h-screen">
                <Header />
                <main className="flex-grow flex items-center justify-center">
                    <Loader2 className="h-12 w-12 animate-spin" />
                </main>
                <Footer />
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex flex-col min-h-screen">
                <Header />
                <main className="flex-grow flex items-center justify-center">
                    <div className="text-center">
                        <h1 className="text-2xl font-bold">Access Denied</h1>
                        <p className="mt-4 text-muted-foreground">You must be logged in to view your profile.</p>
                        <Button asChild className="mt-6">
                            <Link href="/login">Login</Link>
                        </Button>
                    </div>
                </main>
                <Footer />
            </div>
        )
    }

    return (
        <div className="flex flex-col min-h-screen bg-gray-50">
            <Header />
            <main className="flex-grow container mx-auto px-4 py-12">
                <div className="max-w-3xl mx-auto">
                    <h1 className="font-headline text-4xl font-bold mb-8">Your Account</h1>
                    <Tabs defaultValue="profile" className="w-full">
                        <TabsList className="grid w-full grid-cols-4">
                            <TabsTrigger value="profile">Profile</TabsTrigger>
                            <TabsTrigger value="addresses">Addresses</TabsTrigger>
                            <TabsTrigger value="orders">Order History</TabsTrigger>
                            <TabsTrigger value="payment">Payment</TabsTrigger>
                        </TabsList>
                        <TabsContent value="profile" className="mt-6">
                            <ProfileInformationForm user={user} />
                            <ChangePasswordForm />
                            <DeleteAccountSection />
                        </TabsContent>
                        <TabsContent value="addresses" className="mt-6">
                            <AddressManager />
                        </TabsContent>
                        <TabsContent value="orders" className="mt-6">
                            <OrderHistory />
                        </TabsContent>
                        <TabsContent value="payment" className="mt-6">
                            <PaymentMethodManager />
                        </TabsContent>
                    </Tabs>
                </div>
            </main>
            <Footer />
        </div>
    )
}
