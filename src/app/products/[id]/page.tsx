'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { getProductById, Product } from '@/services/product-service';
import { getReviewsForProduct, Review } from '@/services/review-service';
import { getPublicQuestions, QAndA } from '@/services/qanda-service';
import Header from '@/components/header';
import Footer from '@/components/footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, MessageSquare, Heart, ShoppingCart, HelpCircle, Ruler } from 'lucide-react';
import StarRating from '@/components/star-rating';
import { useAuth } from '@/hooks/use-auth';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { submitReview, askQuestionAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { useCart } from '@/context/cart-context';
import { useWishlist } from '@/context/wishlist-context';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const reviewSchema = z.object({
    rating: z.number().min(1, 'Please select a rating.'),
    comment: z.string().optional(),
});

const questionSchema = z.object({
    question: z.string().min(10, 'Your question must be at least 10 characters long.'),
});

function ReviewForm({ productId, onReviewSubmitted }: { productId: string, onReviewSubmitted: () => void }) {
    const { user } = useAuth();
    const { toast } = useToast();
    const form = useForm<z.infer<typeof reviewSchema>>({
        resolver: zodResolver(reviewSchema),
        defaultValues: {
            rating: 0,
            comment: '',
        },
    });

    if (!user) {
        return (
             <div className="mt-8 text-center text-muted-foreground bg-gray-50 p-6 rounded-lg">
                <p>You must be logged in to leave a review.</p>
                <Button asChild className="mt-4">
                    <Link href="/login">Login</Link>
                </Button>
            </div>
        )
    }

    const onSubmit = async (values: z.infer<typeof reviewSchema>) => {
        const result = await submitReview({ ...values, productId });
        if (result.success) {
            toast({
                title: 'Review submitted!',
                description: 'Thanks for your feedback.',
            });
            form.reset();
            onReviewSubmitted();
        } else {
            toast({
                variant: 'destructive',
                title: 'Submission failed',
                description: result.error,
            })
        }
    };

    return (
        <Card className="mt-12 bg-card">
             <CardHeader>
                <CardTitle className="text-xl">Write a Review</CardTitle>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <FormField
                            control={form.control}
                            name="rating"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Your Rating</FormLabel>
                                    <FormControl>
                                        <StarRating rating={field.value} setRating={field.onChange} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="comment"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Your Review (Optional)</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Share your thoughts about the product..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" disabled={form.formState.isSubmitting}>
                            {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Submit Review
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    )
}


function ReviewsList({ reviews }: { reviews: Review[] }) {
    if (reviews.length === 0) {
        return (
            <div className="mt-8 text-center text-muted-foreground">
                <MessageSquare className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-4">No reviews yet. Be the first to share your thoughts!</p>
            </div>
        )
    }

    return (
        <div className="mt-12 space-y-8">
            {reviews.map(review => (
                <Card key={review._id} className="bg-card">
                    <CardHeader className='flex-row justify-between items-start'>
                        <div>
                            <CardTitle className="text-lg">{review.user?.name}</CardTitle>
                             <CardDescription>{new Date(review.createdAt).toLocaleDateString()}</CardDescription>
                        </div>
                        <StarRating rating={review.rating} interactive={false} />
                    </CardHeader>
                    {review.comment && (
                        <CardContent>
                            <p className="text-muted-foreground">{review.comment}</p>
                        </CardContent>
                    )}
                </Card>
            ))}
        </div>
    )
}

function QuestionForm({ productId, onQuestionSubmitted }: { productId: string, onQuestionSubmitted: () => void }) {
    const { user } = useAuth();
    const { toast } = useToast();
    const form = useForm<z.infer<typeof questionSchema>>({
        resolver: zodResolver(questionSchema),
        defaultValues: { question: '' },
    });

    if (!user) {
        return (
            <div className="mt-8 text-center text-muted-foreground bg-gray-50 p-6 rounded-lg">
                <p>You must be logged in to ask a question.</p>
                <Button asChild className="mt-4">
                    <Link href="/login">Login</Link>
                </Button>
            </div>
        )
    }
    
    const onSubmit = async (values: z.infer<typeof questionSchema>) => {
        const result = await askQuestionAction(productId, values.question);
        if (result.success) {
            toast({
                title: 'Question Submitted!',
                description: 'Your question has been sent to the store manager and will be answered soon.',
            });
            form.reset();
            onQuestionSubmitted();
        } else {
            toast({
                variant: 'destructive',
                title: 'Submission Failed',
                description: result.error,
            })
        }
    };
    
    return (
        <Card className="mt-12 bg-card">
            <CardHeader>
                <CardTitle className="text-xl">Ask a Question</CardTitle>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <FormField
                            control={form.control}
                            name="question"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Your Question</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="What would you like to know about this product?" {...field} rows={3} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" disabled={form.formState.isSubmitting}>
                             {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                             Submit Question
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}

function QAndAList({ questions }: { questions: QAndA[] }) {
    if (questions.length === 0) {
        return (
            <div className="mt-8 text-center text-muted-foreground">
                <HelpCircle className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-4">No questions have been answered for this product yet.</p>
            </div>
        )
    }

    return (
        <div className="mt-12 space-y-6">
            {questions.map(qa => (
                <Card key={qa._id} className="bg-card">
                    <CardContent className="p-6">
                        <p className="font-semibold text-primary">Q: {qa.question}</p>
                        <p className="text-sm text-muted-foreground">Asked by {qa.questionByUserName} on {new Date(qa.questionedAt).toLocaleDateString()}</p>
                        <Separator className="my-4" />
                        <p className="font-semibold text-accent-foreground" style={{color: 'hsl(var(--accent))'}}>A: {qa.answer}</p>
                        <p className="text-sm text-muted-foreground">Answered by {qa.answeredByUserName} on {new Date(qa.answeredAt!).toLocaleDateString()}</p>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
}

function SizeChartDialog({ sizeChartUrl }: { sizeChartUrl: string }) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                 <Button variant="outline" size="sm">
                    <Ruler className="mr-2 h-4 w-4" /> Size Chart
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Size Chart</DialogTitle>
                </DialogHeader>
                <div className="relative mt-4 aspect-auto w-full overflow-hidden rounded-md">
                   <Image src={sizeChartUrl} alt="Size Chart" width={800} height={600} className="w-full h-auto object-contain"/>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default function ProductDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [questions, setQuestions] = useState<QAndA[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();
  const { wishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const { toast } = useToast();

  const isWishlisted = wishlist.some(item => item._id === id);

  const handleAddToCart = async () => {
    if (!product) return;
    await addToCart(product);
  };

  const handleWishlistToggle = () => {
    if (!product) return;
    if (isWishlisted) {
      removeFromWishlist(product._id);
    } else {
      addToWishlist(product);
    }
  }

  const fetchProductData = async () => {
    if (!id) return;
    setLoading(true);
    const [productData, reviewsData, questionsData] = await Promise.all([
        getProductById(id),
        getReviewsForProduct(id),
        getPublicQuestions(id),
    ]);
    setProduct(productData);
    setReviews(reviewsData);
    setQuestions(questionsData);
    setLoading(false);
  }

  useEffect(() => {
    fetchProductData();
  }, [id]);


  if (loading) {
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

  if (!product) {
    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-4xl font-bold">Product Not Found</h1>
                    <p className="mt-4 text-muted-foreground">Sorry, we couldn't find the product you're looking for.</p>
                    <Button asChild className="mt-6">
                        <a href="/products">Back to Products</a>
                    </Button>
                </div>
            </main>
            <Footer />
        </div>
    );
  }
  
  const discountedPrice = product.discountPercentage 
    ? product.price * (1 - product.discountPercentage / 100) 
    : product.price;

  return (
    <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <main className="flex-grow container mx-auto px-4 py-12">
            <div className="grid md:grid-cols-2 gap-12 items-start">
                <div className="relative w-full aspect-square rounded-lg overflow-hidden shadow-xl">
                    <Carousel className="w-full h-full" opts={{ loop: true }}>
                        <CarouselContent>
                            {product.imageUrls.map((url, index) => (
                                <CarouselItem key={index}>
                                    <div className="relative w-full aspect-square">
                                        <Image
                                            src={url}
                                            alt={`${product.name} image ${index + 1}`}
                                            fill
                                            className="object-cover"
                                            data-ai-hint={product.hint}
                                        />
                                    </div>
                                </CarouselItem>
                            ))}
                        </CarouselContent>
                         {product.imageUrls.length > 1 && (
                            <>
                                <CarouselPrevious className="absolute left-4 top-1/2 -translate-y-1/2 z-10" />
                                <CarouselNext className="absolute right-4 top-1/2 -translate-y-1/2 z-10" />
                            </>
                        )}
                    </Carousel>
                    {product.discountPercentage && product.discountPercentage > 0 && (
                        <div className="absolute top-4 left-4 bg-red-500 text-white text-sm font-bold px-3 py-1.5 rounded-full">
                            {product.discountPercentage}% OFF
                        </div>
                    )}
                </div>
                <div className="space-y-6">
                    <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{product.category}</p>
                    <h1 className="font-headline text-4xl md:text-5xl font-bold">{product.name}</h1>
                    <div className="flex items-baseline gap-4">
                        <p className={`text-3xl font-bold ${product.discountPercentage ? 'text-red-500' : 'text-primary'}`}>
                            ${discountedPrice.toFixed(2)}
                        </p>
                        {product.discountPercentage && product.discountPercentage > 0 && (
                            <p className="text-2xl text-muted-foreground line-through">
                                ${product.price.toFixed(2)}
                            </p>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <StarRating rating={product.averageRating} interactive={false} />
                        <span className="text-sm text-muted-foreground">({product.reviewCount} reviews)</span>
                    </div>

                    <p className="text-lg text-muted-foreground">{product.description}</p>
                    
                     <div className="flex items-center gap-2">
                        <span className="font-semibold">Sizes:</span>
                        <div className="flex gap-2">
                            {product.sizes.map(size => <span key={size} className="px-3 py-1 border rounded-md text-sm">{size}</span>)}
                        </div>
                     </div>
                     <div className="flex items-center gap-2">
                        <span className="font-semibold">Colors:</span>
                        <div className="flex gap-2">
                             {product.colors.map(color => <span key={color} className="px-3 py-1 border rounded-md text-sm">{color}</span>)}
                        </div>
                     </div>

                    {product.sizeChartUrl && <SizeChartDialog sizeChartUrl={product.sizeChartUrl} />}

                    <div className="flex items-center gap-4 pt-4">
                        <Button size="lg" className="w-full md:w-auto" onClick={handleAddToCart}>
                            <ShoppingCart className="mr-2 h-5 w-5" /> Add to Cart
                        </Button>
                        <Button size="lg" variant="outline" onClick={handleWishlistToggle}>
                            <Heart className={`mr-2 h-5 w-5 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                            {isWishlisted ? 'Wishlisted' : 'Wishlist'}
                        </Button>
                    </div>
                </div>
            </div>
            
            <Separator className="my-16" />

            <div>
                <h2 className="font-headline text-3xl font-bold text-center">Questions &amp; Answers</h2>
                <QAndAList questions={questions} />
                <QuestionForm productId={id} onQuestionSubmitted={fetchProductData} />
            </div>

            <Separator className="my-16" />
            
            <div>
                <h2 className="font-headline text-3xl font-bold text-center">Customer Reviews</h2>
                <ReviewsList reviews={reviews} />
                <ReviewForm productId={id} onReviewSubmitted={fetchProductData} />
            </div>

        </main>
        <Footer />
    </div>
  );
}
