
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, CreditCard, Truck, Home, AlertCircle, ShoppingCart, Ticket, CheckCircle, XCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import Header from '@/components/header';
import Footer from '@/components/footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Form, FormField } from '@/components/ui/form';
import { Input } from '@/components/ui/input';

import { getAddressesAction, getPaymentMethodsAction, getCartAction, placeOrderAction, validateDiscountCodeAction, getSettingsAction } from '@/app/actions';
import type { Address } from '@/services/user-service';
import type { PaymentMethod } from '@/services/user-service';
import type { CartItem } from '@/context/cart-context';
import { useAuth } from '@/hooks/use-auth';
import type { Discount } from '@/services/discount-service';
import type { Settings } from '@/services/settings-service';

const checkoutSchema = z.object({
  shippingAddressId: z.string().min(1, 'Please select a shipping address.'),
  paymentMethodId: z.string().min(1, 'Please select a payment method.'),
});

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [discountCode, setDiscountCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<Discount | null>(null);
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);

  const form = useForm<z.infer<typeof checkoutSchema>>({
    resolver: zodResolver(checkoutSchema),
  });

  useEffect(() => {
    async function loadCheckoutData() {
      if (authLoading) return;
      if (!user) {
        router.push('/login');
        return;
      }
      setLoading(true);
      const [userAddresses, userPaymentMethods, userCart, appSettings] = await Promise.all([
        getAddressesAction(),
        getPaymentMethodsAction(),
        getCartAction(),
        getSettingsAction(),
      ]);

      setAddresses(userAddresses);
      setPaymentMethods(userPaymentMethods);
      setCart(userCart as CartItem[]);
      setSettings(appSettings);
      
      const defaultAddress = userAddresses.find(a => a.isDefault);
      if (defaultAddress) {
        form.setValue('shippingAddressId', defaultAddress._id!);
      }
      
      const defaultPayment = userPaymentMethods.find(p => p.isDefault);
       if (defaultPayment && appSettings.paymentMethods.card) {
        form.setValue('paymentMethodId', defaultPayment._id!);
      } else if (appSettings.paymentMethods.cod) {
        form.setValue('paymentMethodId', 'cod'); // Default to COD if no card is default or cards are disabled
      } else if (userPaymentMethods.length > 0 && appSettings.paymentMethods.card) {
         form.setValue('paymentMethodId', userPaymentMethods[0]._id!);
      }


      if (userCart.length === 0) {
        toast({
          title: "Your cart is empty",
          description: "Add items to your cart before proceeding to checkout.",
          variant: "destructive"
        });
        router.push('/products');
      }

      setLoading(false);
    }
    loadCheckoutData();
  }, [user, authLoading, router, form, toast]);

  const handleApplyDiscount = async () => {
    if (!discountCode) {
      setDiscountError('Please enter a discount code.');
      return;
    }
    setIsApplyingDiscount(true);
    setDiscountError(null);
    setAppliedDiscount(null);

    const result = await validateDiscountCodeAction(discountCode);
    if (result.success && result.data) {
      setAppliedDiscount(result.data);
      let description = result.data.discountType === 'percentage'
        ? `You've received a ${result.data.discountValue}% discount.`
        : `You've received a $${result.data.discountValue.toFixed(2)} discount.`;

      if (result.data.category) {
        description += ` on all ${result.data.subcategory || result.data.category} items.`;
      }
      toast({
        title: 'Discount Applied!',
        description: description,
      });
    } else {
      setDiscountError(result.error || 'Invalid or expired discount code.');
    }
    setIsApplyingDiscount(false);
  };


  const onSubmit = async (values: z.infer<typeof checkoutSchema>) => {
    const result = await placeOrderAction({
      ...values,
      discountCode: appliedDiscount?.code,
    });
    if (result.success && result.orderId) {
      toast({
        title: 'Order Placed!',
        description: 'Your order has been successfully placed.',
      });
      router.push(`/order/${result.orderId}`);
    } else {
      toast({
        variant: 'destructive',
        title: 'Checkout Failed',
        description: result.error || 'An unexpected error occurred.',
      });
    }
  };

  const { subtotal, discountAmount } = cart.reduce((acc, item) => {
    const itemPrice = item.discountPercentage
        ? item.price * (1 - item.discountPercentage / 100)
        : item.price;
    
    acc.subtotal += itemPrice * item.quantity;

    let itemDiscount = 0;
    if (appliedDiscount) {
      const isApplicable = 
        !appliedDiscount.category || // Applies to all
        (item.category === appliedDiscount.category && !appliedDiscount.subcategory) || // Applies to category
        (item.category === appliedDiscount.category && item.subcategory === appliedDiscount.subcategory); // Applies to subcategory

      if (isApplicable) {
        if(appliedDiscount.discountType === 'percentage') {
            itemDiscount = (itemPrice * appliedDiscount.discountValue / 100) * item.quantity;
        }
      }
    }
    acc.discountAmount += itemDiscount;

    return acc;
  }, { subtotal: 0, discountAmount: 0 });

  const finalDiscountAmount = () => {
    if (!appliedDiscount) return 0;
    if (appliedDiscount.discountType === 'fixed') {
        return Math.min(appliedDiscount.discountValue, subtotal);
    }
    // For percentage, it's already calculated per item
    return discountAmount;
  }
  
  const totalDiscount = finalDiscountAmount();
  const finalTotalPrice = subtotal - totalDiscount;


  if (loading || authLoading) {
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

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="font-headline text-4xl font-bold mb-8 text-center">Checkout</h1>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid md:grid-cols-3 gap-8 items-start">
              <div className="md:col-span-2 space-y-8">
                
                {/* Shipping Address */}
                <Card>
                  <CardHeader><CardTitle>Shipping Address</CardTitle></CardHeader>
                  <CardContent>
                    <FormField
                      control={form.control}
                      name="shippingAddressId"
                      render={({ field }) => (
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="space-y-4">
                          {addresses.map((address) => (
                             <Label key={address._id} htmlFor={address._id} className="flex items-start p-4 border rounded-md cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary">
                              <RadioGroupItem value={address._id!} id={address._id} className="mt-1"/>
                               <div className="ml-4">
                                <p className="font-semibold flex items-center gap-2">
                                  <Home className="h-5 w-5" />
                                  <span>{address.isDefault ? 'Default Address' : 'Address'}</span>
                                </p>
                                <p className="text-muted-foreground mt-1">
                                  {address.street}, {address.upazila}, {address.city}, {address.zipCode}, {address.country}
                                </p>
                               </div>
                            </Label>
                          ))}
                           {addresses.length === 0 && (
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>No Address Found</AlertTitle>
                                <AlertDescription>
                                Please add a shipping address to your profile before checking out.
                                 <Button asChild variant="link" className="p-0 h-auto ml-1">
                                    <Link href="/profile?tab=addresses">Add Address</Link>
                                </Button>
                                </AlertDescription>
                            </Alert>
                            )}
                        </RadioGroup>
                      )}
                    />
                     {form.formState.errors.shippingAddressId && <p className="text-sm font-medium text-destructive mt-2">{form.formState.errors.shippingAddressId.message}</p>}
                  </CardContent>
                </Card>

                {/* Payment Method */}
                <Card>
                  <CardHeader><CardTitle>Payment Method</CardTitle></CardHeader>
                  <CardContent>
                     <FormField
                      control={form.control}
                      name="paymentMethodId"
                      render={({ field }) => (
                        <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="space-y-4">
                            {settings?.paymentMethods.cod && (
                                <Label htmlFor="cod" className="flex items-start p-4 border rounded-md cursor-pointer has-[:checked]:bg-primary/5 has-[:checked]:border-primary">
                                    <RadioGroupItem value="cod" id="cod" className="mt-1"/>
                                    <div className="ml-4">
                                        <p className="font-semibold flex items-center gap-2"><Truck className="h-5 w-5" /> Cash on Delivery</p>
                                        <p className="text-muted-foreground mt-1">Pay with cash upon delivery.</p>
                                    </div>
                                </Label>
                            )}
                          {settings?.paymentMethods.card && paymentMethods.map((method) => (
                             <Label key={method._id} htmlFor={method._id} className="flex items-start p-4 border rounded-md cursor-pointer has-[:checked]:bg-primary/5 has[:checked]:border-primary">
                               <RadioGroupItem value={method._id!} id={method._id} className="mt-1"/>
                               <div className="ml-4">
                                <p className="font-semibold flex items-center gap-2">
                                  <CreditCard className="h-5 w-5" />
                                  <span>{method.cardType} ending in {method.last4}</span>
                                </p>
                                <p className="text-muted-foreground mt-1">Expires {method.expiryDate}</p>
                               </div>
                            </Label>
                          ))}
                           {!settings?.paymentMethods.card && !settings?.paymentMethods.cod && (
                             <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>No Payment Methods Available</AlertTitle>
                                <AlertDescription>
                                    The store is currently not accepting payments. Please contact support.
                                </AlertDescription>
                            </Alert>
                           )}
                        </RadioGroup>
                      )}
                    />
                    {form.formState.errors.paymentMethodId && <p className="text-sm font-medium text-destructive mt-2">{form.formState.errors.paymentMethodId.message}</p>}
                  </CardContent>
                </Card>
              </div>

              {/* Order Summary */}
              <div className="md:col-span-1">
                <Card className="sticky top-24">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <ShoppingCart className="h-6 w-6"/> Order Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {cart.map(item => {
                        const displayPrice = item.discountPercentage
                            ? item.price * (1 - item.discountPercentage / 100)
                            : item.price;
                        return (
                          <div key={item._id} className="flex items-center gap-4">
                            <div className="relative w-16 h-20 rounded-md overflow-hidden">
                               <Image src={(item.imageUrls && item.imageUrls[0]) || 'https://placehold.co/64x80'} alt={item.name} fill className="object-cover" />
                               <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center">{item.quantity}</span>
                            </div>
                            <div className="flex-grow">
                              <p className="font-medium leading-tight">{item.name}</p>
                            </div>
                            <p className="font-semibold">${(displayPrice * item.quantity).toFixed(2)}</p>
                          </div>
                        )
                    })}
                    <Separator />
                    
                    {/* Discount Code */}
                    <div className="space-y-2">
                      <Label htmlFor="discount-code">Discount Code</Label>
                      <div className="flex space-x-2">
                        <Input 
                          id="discount-code" 
                          placeholder="Enter code" 
                          value={discountCode}
                          onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                          disabled={isApplyingDiscount || !!appliedDiscount}
                        />
                        <Button 
                          type="button" 
                          variant="secondary" 
                          onClick={handleApplyDiscount}
                          disabled={isApplyingDiscount || !discountCode}
                          className="w-28"
                        >
                          {isApplyingDiscount ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
                        </Button>
                      </div>
                      {discountError && <p className="text-sm text-destructive flex items-center gap-1"><XCircle className="h-4 w-4" /> {discountError}</p>}
                      {appliedDiscount && <p className="text-sm text-green-600 flex items-center gap-1"><CheckCircle className="h-4 w-4" /> Code "{appliedDiscount.code}" applied!</p>}
                    </div>
                    
                    <Separator />

                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>${subtotal.toFixed(2)}</span>
                      </div>
                       {appliedDiscount && (
                        <div className="flex justify-between text-green-600">
                          <span>Discount</span>
                          <span>-${totalDiscount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold text-lg">
                        <span>Total</span>
                        <span>${finalTotalPrice.toFixed(2)}</span>
                      </div>
                    </div>

                    <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting || loading}>
                      {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Place Order
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </form>
          </Form>
        </div>
      </main>
      <Footer />
    </div>
  );
}

    
