
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Product } from '@/services/product-service';
import { getWishlistAction, addToWishlistAction, removeFromWishlistAction } from '@/app/actions';
import { toast } from '@/hooks/use-toast';

interface WishlistContextType {
  wishlist: Product[];
  addToWishlist: (product: Product) => Promise<void>;
  removeFromWishlist: (productId: string) => Promise<void>;
  loading: boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider = ({ children }: { children: ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWishlist = useCallback(async () => {
    if (user) {
      setLoading(true);
      const dbWishlist = await getWishlistAction();
      setWishlist(dbWishlist);
      setLoading(false);
    } else {
        // Wishlist is not persisted for guests
        setWishlist([]);
        setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
        fetchWishlist();
    }
  }, [user, authLoading, fetchWishlist]);

  const addToWishlist = async (product: Product) => {
    if (!user) {
       toast({
        variant: 'destructive',
        title: 'Authentication Required',
        description: 'Please log in to add items to your wishlist.',
      });
      return;
    }
    const result = await addToWishlistAction(product._id);
    if(result.success) {
       setWishlist((prev) => {
        if (prev.some(item => item._id === product._id)) return prev;
        return [...prev, product]
      });
      toast({
        title: "Added to wishlist!",
        description: `${product.name} has been added to your wishlist.`,
      });
    } else {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: result.error || 'Could not add item to wishlist.',
        })
    }
  };

  const removeFromWishlist = async (productId: string) => {
    if (!user) return;
    const result = await removeFromWishlistAction(productId);
    if (result.success) {
        setWishlist((prev) => prev.filter((item) => item._id !== productId));
        toast({
            title: "Removed from wishlist",
            description: `The item has been removed from your wishlist.`,
        });
    }
  };
  
  return (
    <WishlistContext.Provider value={{ wishlist, addToWishlist, removeFromWishlist, loading }}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = (): WishlistContextType => {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};
