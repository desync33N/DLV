
'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Product } from '@/services/product-service';
import { getCartAction, addToCartAction, removeFromCartAction, updateCartItemQuantityAction } from '@/app/actions';
import { useDebounce } from 'use-debounce';
import { toast } from '@/hooks/use-toast';

export interface CartItem extends Product {
  quantity: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  clearCart: () => void;
  loading: boolean;
  totalItems: number;
  totalPrice: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCart = useCallback(async () => {
    setLoading(true);
    if (user) {
      const dbCart = await getCartAction();
      setCart(dbCart as CartItem[]);
    } else {
      setCart([]); // Guests have empty carts
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      fetchCart();
    }
  }, [user, authLoading, fetchCart]);
  

  const addToCart = async (product: Product, quantity = 1) => {
     if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication Required',
        description: 'Please log in to add items to your cart.',
      });
      return;
    }

    const result = await addToCartAction(product._id);
    if(result.success) {
        setCart((prevCart) => {
          const existingItem = prevCart.find((item) => item._id === product._id);
          if (existingItem) {
            return prevCart.map((item) =>
              item._id === product._id ? { ...item, quantity: item.quantity + quantity } : item
            );
          }
          return [...prevCart, { ...product, quantity }];
        });
        toast({
          title: "Added to cart!",
          description: `${product.name} has been added to your shopping cart.`,
        });
    } else {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: result.error || 'Could not add item to cart.',
        })
    }
  };

  const removeFromCart = async (productId: string) => {
    if (!user) return;
    const result = await removeFromCartAction(productId);
     if(result.success) {
        setCart((prevCart) => prevCart.filter((item) => item._id !== productId));
     }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    if (!user) return;
    if (quantity < 1) {
      await removeFromCart(productId);
      return;
    }
     const result = await updateCartItemQuantityAction(productId, quantity);

     if (result.success) {
        setCart((prevCart) =>
          prevCart.map((item) =>
            item._id === productId ? { ...item, quantity } : item
          )
        );
     }
  };

  const clearCart = () => {
    // This would need a backend implementation to clear the cart for a user.
    // For now, it only clears local state.
    setCart([]);
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce((sum, item) => {
    const price = item.discountPercentage 
      ? item.price * (1 - item.discountPercentage / 100) 
      : item.price;
    return sum + price * item.quantity;
  }, 0);


  return (
    <CartContext.Provider
      value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, loading, totalItems, totalPrice }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = (): CartContextType => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
