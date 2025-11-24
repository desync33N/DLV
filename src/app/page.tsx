

'use client';
import Image from 'next/image';
import Link from 'next/link';
import Autoplay from "embla-carousel-autoplay"

import { Card, CardContent } from '@/components/ui/card';
import AIStylistForm from '@/components/ai-stylist-form';
import Header from '@/components/header';
import Footer from '@/components/footer';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Button } from '@/components/ui/button';
import { getProducts, Product } from '@/services/product-service';
import React from 'react';
import { getActivePromotions, Promotion } from '@/services/promotion-service';
import { getPublishedBlogPosts, BlogPost } from '@/services/blog-service';

function BlogSection() {
    const [posts, setPosts] = React.useState<BlogPost[]>([]);

    React.useEffect(() => {
        async function loadPosts() {
            const fetchedPosts = await getPublishedBlogPosts(3);
            setPosts(fetchedPosts);
        }
        loadPosts();
    }, []);

    if (posts.length === 0) {
        return null; // Don't render the section if there are no posts
    }

    return (
        <section id="blog" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <h2 className="font-headline text-3xl md:text-4xl font-bold text-center mb-12">
              From Our Blog
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {posts.map((post) => (
                <Card key={post._id} className="group overflow-hidden shadow-lg transition-transform duration-300 ease-in-out hover:-translate-y-2 hover:shadow-2xl">
                  <CardContent className="p-0">
                    <Link href={`/blog/${post.slug}`}>
                      <div className="relative h-60 w-full">
                        <Image
                          src={post.imageUrl}
                          alt={post.title}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          data-ai-hint={post.hint}
                        />
                      </div>
                    </Link>
                    <div className="p-6 bg-card">
                      <h3 className="font-headline text-xl font-bold mb-2">{post.title}</h3>
                      <p className="text-muted-foreground mb-4">{post.excerpt}</p>
                      <Button variant="link" asChild className="p-0 text-accent">
                        <Link href={`/blog/${post.slug}`}>Read More &rarr;</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
    );
}

const heroSlides = [
  {
    id: 1,
    headline: "Discover Your Signature Style",
    description: "Elegance Redefined. Curated fashion and your personal AI stylist.",
    imageUrl: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    hint: "fashion model sale",
  },
  {
    id: 2,
    headline: "New Autumn Collection Arrived",
    description: "Embrace the new season with our latest trends and timeless pieces.",
    imageUrl: "https://images.unsplash.com/photo-1532453288672-3a27e9be9efd?q=80&w=1964&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    hint: "woman autumn fashion",
  },
  {
    id: 3,
    headline: "The Future of Fashion is Here",
    description: "Get personalized recommendations from our cutting-edge AI stylist.",
    imageUrl: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?q=80&w=1974&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%.3D%3D",
    hint: "man modern fashion",
  },
]

function FeaturedProducts() {
  const [products, setProducts] = React.useState<Product[]>([]);

  React.useEffect(() => {
    async function loadProducts() {
      const featuredProducts = await getProducts('', 'All', 'All', 4);
      setProducts(featuredProducts);
    }
    loadProducts();
  }, []);

  return (
    <div className="max-w-7xl mx-auto">
      <h2 className="font-headline text-3xl md:text-4xl font-bold text-center mb-12">
        Featured Products
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {products.map((product) => {
          const discountedPrice = product.discountPercentage 
            ? product.price * (1 - product.discountPercentage / 100) 
            : product.price;

          return (
            <Link key={product._id} href={`/products/${product._id}`} className="block group">
              <Card className="overflow-hidden shadow-lg transition-transform duration-300 ease-in-out hover:-translate-y-2 hover:shadow-2xl h-full flex flex-col">
                <CardContent className="p-0 flex-grow flex flex-col">
                  <div className="relative h-80 w-full">
                    <Image
                      src={product.imageUrls[0]}
                      alt={product.name}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      data-ai-hint={product.hint}
                    />
                     {product.discountPercentage && product.discountPercentage > 0 && (
                        <div className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                            {product.discountPercentage}% OFF
                        </div>
                    )}
                  </div>
                  <div className="p-4 bg-card flex-grow flex flex-col justify-between">
                    <div>
                      <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{product.category}</p>
                      <h3 className="font-headline text-lg font-semibold mt-1">{product.name}</h3>
                    </div>
                    <div className="flex items-baseline gap-2 mt-2">
                        <p className={`text-lg font-bold ${product.discountPercentage ? 'text-red-500' : 'text-primary'}`}>
                            ${discountedPrice.toFixed(2)}
                        </p>
                        {product.discountPercentage && (
                            <p className="text-sm text-muted-foreground line-through">
                                ${product.price.toFixed(2)}
                            </p>
                        )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
       <div className="mt-12 text-center">
        <Button asChild size="lg">
          <Link href="/products">View All Products</Link>
        </Button>
      </div>
    </div>
  );
}

function PromotionsCarousel() {
  const [promotions, setPromotions] = React.useState<Promotion[]>([]);
   const plugin = React.useRef(
    Autoplay({ delay: 5000, stopOnInteraction: true })
  )

  React.useEffect(() => {
    async function loadPromotions() {
      const activePromotions = await getActivePromotions();
      setPromotions(activePromotions);
    }
    loadPromotions();
  }, []);

  if (promotions.length === 0) {
    return null;
  }

  return (
    <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
      <Carousel
        className="w-full max-w-6xl mx-auto"
        opts={{ loop: true }}
        plugins={[plugin.current]}
        onMouseEnter={plugin.current.stop}
        onMouseLeave={plugin.current.reset}
      >
        <CarouselContent>
          {promotions.map((promo) => (
            <CarouselItem key={promo._id}>
              <Link href={promo.linkUrl} target="_blank" rel="noopener noreferrer">
                <div className="relative w-full aspect-[3/1] rounded-lg overflow-hidden shadow-lg group">
                  <Image
                    src={promo.imageUrl}
                    alt={promo.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                     <h2 className="font-headline text-3xl md:text-4xl font-bold text-white tracking-tight drop-shadow-lg">
                        {promo.title}
                      </h2>
                  </div>
                </div>
              </Link>
            </CarouselItem>
          ))}
        </CarouselContent>
        {promotions.length > 1 && (
            <>
                <CarouselPrevious className="absolute left-4 top-1/2 -translate-y-1/2 z-10 hidden md:flex" />
                <CarouselNext className="absolute right-4 top-1/2 -translate-y-1/2 z-10 hidden md:flex" />
            </>
        )}
      </Carousel>
    </section>
  );
}


export default function Home() {
   const plugin = React.useRef(
    Autoplay({ delay: 3000, stopOnInteraction: true })
  )

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative w-full h-[60vh] md:h-[80vh]">
          <Carousel
            className="w-full h-full"
            opts={{
              loop: true,
            }}
            plugins={[plugin.current]}
            onMouseEnter={plugin.current.stop}
            onMouseLeave={plugin.current.reset}
          >
            <CarouselContent>
              {heroSlides.map((slide) => (
                <CarouselItem key={slide.id}>
                  <div className="relative w-full h-[60vh] md:h-[80vh]">
                    <Image
                      src={slide.imageUrl}
                      alt={slide.headline}
                      fill
                      className="object-cover"
                      data-ai-hint={slide.hint}
                      priority={slide.id === 1}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-white p-4">
                       <h1 className="font-headline text-4xl md:text-6xl font-bold text-white tracking-tight drop-shadow-lg">
                        {slide.headline}
                      </h1>
                      <p className="mt-4 max-w-2xl mx-auto text-lg md:text-xl text-white/90 drop-shadow-md">
                        {slide.description}
                      </p>
                    </div>
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="absolute left-4 top-1/2 -translate-y-1/2 z-10 hidden md:flex" />
            <CarouselNext className="absolute right-4 top-1/2 -translate-y-1/2 z-10 hidden md:flex" />
          </Carousel>
        </section>

        {/* Featured Products */}
        <section id="featured-products" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
          <FeaturedProducts />
        </section>

        {/* Promotions Carousel */}
        <PromotionsCarousel />
        
        {/* AI Stylist */}
        <section id="ai-stylist" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-card shadow-inner">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="font-headline text-3xl md:text-4xl font-bold mb-4">Meet Your AI Stylist</h2>
            <p className="text-lg text-muted-foreground mb-8">
              Get personalized fashion advice. Describe your style, occasion, or a specific item, and let our AI create the perfect look for you.
            </p>
            <AIStylistForm />
          </div>
        </section>

        {/* Blog Section */}
        <BlogSection />
        
      </main>
      <Footer />
    </div>
  );
}

