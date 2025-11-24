
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';

import { useWishlist } from '@/context/wishlist-context';
import { useCart } from '@/context/cart-context';
import { Button } from '@/components/ui/button';
import Header from '@/components/header';
import Footer from '@/components/footer';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Product } from '@/services/product-service';

export default function WishlistPage() {
  const { wishlist, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { toast } = useToast();

  const handleMoveToCart = async (product: Product) => {
    await addToCart(product);
    await removeFromWishlist(product._id);
    toast({
      title: "Moved to cart!",
      description: `${product.name} has been moved to your shopping cart.`,
    });
  };
  
   const handleRemoveFromWishlist = async (productId: string) => {
    await removeFromWishlist(productId);
    toast({
      title: "Removed from wishlist",
      description: `The item has been removed from your wishlist.`,
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-12">
        <h1 className="font-headline text-4xl font-bold mb-8 text-center">Your Wishlist</h1>
        {wishlist.length === 0 ? (
          <div className="text-center text-muted-foreground py-16">
            <Heart className="mx-auto h-16 w-16 text-gray-400" />
            <p className="mt-6 text-xl">Your wishlist is empty.</p>
            <p className="mt-2">Add items you love to your wishlist to keep track of them.</p>
            <Button asChild className="mt-8">
              <Link href="/products">Discover Products</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {wishlist.map((product) => (
              <Card key={product._id} className="overflow-hidden shadow-lg group">
                <CardContent className="p-0">
                   <Link href={`/products/${product._id}`} className="block">
                    <div className="relative h-80 w-full">
                      <Image
                        src={product.imageUrls[0]}
                        alt={product.name}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        data-ai-hint={product.hint}
                      />
                    </div>
                  </Link>
                  <div className="p-4 bg-card">
                    <h3 className="font-headline text-lg font-semibold">{product.name}</h3>
                    <p className="text-lg font-bold text-primary mt-1">${product.price}</p>
                    <div className="mt-4 flex flex-col gap-2">
                       <Button onClick={() => handleMoveToCart(product)}>
                        <ShoppingCart className="mr-2 h-4 w-4" /> Move to Cart
                      </Button>
                      <Button variant="outline" onClick={() => handleRemoveFromWishlist(product._id)}>
                        <Trash2 className="mr-2 h-4 w-4" /> Remove
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
