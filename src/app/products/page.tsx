'use client';

import Header from '@/components/header';
import Footer from '@/components/footer';
import ProductSection from '@/components/product-section';
import { Suspense } from 'react';

export default function ProductsPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow">
        <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto text-center mb-12">
                <h1 className="font-headline text-4xl md:text-5xl font-bold">Our Products</h1>
                <p className="text-lg text-muted-foreground mt-4">Browse our curated collection of fine clothing and accessories.</p>
            </div>
            <Suspense>
                <ProductSection />
            </Suspense>
        </section>
      </main>
      <Footer />
    </div>
  );
}
