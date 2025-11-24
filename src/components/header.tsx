

'use client';

import Link from 'next/link';
import { Shirt, User, Heart, Shield, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { logout } from '@/services/auth-service';
import CartSheet from './cart-sheet';
import { useWishlist } from '@/context/wishlist-context';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';

export default function Header({ className }: { className?: string }) {
  const { user, loading } = useAuth();
  const { wishlist } = useWishlist();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push('/');
    router.refresh();
  };

  const getProfileLink = () => {
    if (!user) return '/login';
    switch (user.role) {
        case 'admin':
        case 'manager':
            return '/admin/dashboard';
        case 'delivery_staff':
            return '/delivery/dashboard';
        case 'customer':
        default:
            return '/profile';
    }
  };

  return (
    <header className={cn("sticky top-0 z-50 w-full border-b bg-card/95 backdrop-blur-sm", className)}>
      <div className="container flex h-16 items-center">
        <div className="mr-4 flex items-center">
          <Link href="/" className="flex items-center gap-2">
            <Shirt className="h-7 w-7 text-primary" />
            <span className="font-headline text-2xl font-bold">DLV</span>
          </Link>
        </div>
        <nav className="hidden md:flex items-center space-x-6 text-sm font-medium">
          <Link
            href="/products"
            className="transition-colors hover:text-primary"
          >
            Products
          </Link>
          <Link
            href="/#ai-stylist"
            className="transition-colors hover:text-primary"
          >
            AI Stylist
          </Link>
          <Link
            href="/#blog"
            className="transition-colors hover:text-primary"
          >
            Blog
          </Link>
          <Link
            href="/#contact"
            className="transition-colors hover:text-primary"
          >
            Contact
          </Link>
        </nav>
        <div className="flex flex-1 items-center justify-end space-x-2">
           <Link href="/wishlist" passHref>
             <Button variant="ghost" size="icon" className="relative">
                <Heart className="h-5 w-5" />
                <span className="sr-only">Wishlist</span>
                {wishlist.length > 0 && (
                   <Badge
                    variant="destructive"
                    className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                  >
                    {wishlist.length}
                  </Badge>
                )}
             </Button>
           </Link>
          <CartSheet />
          {!loading && (
             <div className="flex items-center gap-2">
              {user ? (
                 <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      <span className='hidden sm:inline'>{user.name}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>My Account</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                     <DropdownMenuItem asChild>
                      <Link href={getProfileLink()}>
                        {user.role === 'customer' ? 'Profile' : 'Dashboard'}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout}>Logout</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <>
                  <Button variant="ghost" asChild>
                    <Link href="/login">Login</Link>
                  </Button>
                  <Button asChild>
                    <Link href="/signup">Sign Up</Link>
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
