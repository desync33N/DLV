

'use client';

import { useState, useEffect, useCallback, Suspense, MouseEvent } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import Image from 'next/image';
import { Search, ShoppingCart, Heart } from 'lucide-react';
import { useDebounce } from 'use-debounce';
import Link from 'next/link';

import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getProducts, Product } from '@/services/product-service';
import { Skeleton } from '@/components/ui/skeleton';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useCart } from '@/context/cart-context';
import { useWishlist } from '@/context/wishlist-context';
import StarRating from './star-rating';
import { getCategories, Category } from '@/services/category-service';
import { Separator } from './ui/separator';

interface ProductGridProps {
    query: string;
    category: string;
    subcategory: string;
    priceRange: [number, number];
    tag: string | null;
}


function ProductGrid({ query, category, subcategory, priceRange, tag }: ProductGridProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();
  const { wishlist, addToWishlist, removeFromWishlist } = useWishlist();

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      
      const priceMin = priceRange[0];
      const priceMax = priceRange[1];
      
      let effectivePriceRange: [number, number] | undefined;
      if(priceMin > 0 || priceMax < MAX_PRICE) {
          effectivePriceRange = [priceMin, priceMax];
      }

      const fetchedProducts = await getProducts(query, category, subcategory, undefined, effectivePriceRange, tag || undefined);
      
      setProducts(fetchedProducts);
      setLoading(false);
    }
    fetchProducts();
  }, [query, category, subcategory, priceRange, tag]);

  const handleWishlistToggle = (e: MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    const isWishlisted = wishlist.some(item => item._id === product._id);
    if (isWishlisted) {
      removeFromWishlist(product._id);
    } else {
      addToWishlist(product);
    }
  };

  const handleAddToCart = (e: MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product);
  }

  if (loading) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="overflow-hidden shadow-lg">
                    <CardContent className="p-0">
                        <Skeleton className="h-80 w-full" />
                        <div className="p-4 bg-card space-y-2">
                            <Skeleton className="h-4 w-1/4" />
                            <Skeleton className="h-5 w-3/4" />
                             <Skeleton className="h-4 w-1/2" />
                            <Skeleton className="h-6 w-1/2" />
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
      {products.length > 0 ? (
        products.map((product) => {
           const isWishlisted = wishlist.some(item => item._id === product._id);
           const discountedPrice = product.discountPercentage 
            ? product.price * (1 - product.discountPercentage / 100) 
            : product.price;

           return (
            <Card key={product._id} className="overflow-hidden shadow-lg transition-transform duration-300 ease-in-out hover:-translate-y-2 hover:shadow-2xl h-full flex flex-col group">
                <CardContent className="p-0 flex-grow flex flex-col">
                  <Link href={`/products/${product._id}`} className="block">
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
                  </Link>
                  <div className="p-4 bg-card flex-grow flex flex-col justify-between">
                    <div>
                      <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{product.category} {product.subcategory ? `> ${product.subcategory}`: ''}</p>
                      <h3 className="font-headline text-lg font-semibold mt-1"><Link href={`/products/${product._id}`} className="hover:underline">{product.name}</Link></h3>
                        <div className="flex items-center gap-2 mt-2">
                            <StarRating rating={product.averageRating} interactive={false} />
                            <span className="text-xs text-muted-foreground">({product.reviewCount} reviews)</span>
                        </div>
                    </div>
                    <div>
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
                        <div className="mt-4 flex items-center gap-2">
                            <Button size="sm" className="w-full" onClick={(e) => handleAddToCart(e, product)}>
                                <ShoppingCart className="mr-2 h-4 w-4" /> Add to Cart
                            </Button>
                            <Button size="sm" variant="outline" onClick={(e) => handleWishlistToggle(e, product)}>
                                <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                            </Button>
                        </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
           )
        })
      ) : (
        <div className="col-span-full text-center text-muted-foreground py-16">
          <p className="text-lg">No products found matching your criteria.</p>
          <p>Try adjusting your filters.</p>
        </div>
      )}
    </div>
  );
}

const MAX_PRICE = 500;

export default function ProductSection() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const [activeCategory, setActiveCategory] = useState(searchParams.get('category') || 'All');
  const [activeSubcategory, setActiveSubcategory] = useState(searchParams.get('subcategory') || 'All');
  const [priceRange, setPriceRange] = useState<[number, number]>(() => {
    const min = searchParams.get('priceMin');
    const max = searchParams.get('priceMax');
    return [min ? Number(min) : 0, max ? Number(max) : MAX_PRICE];
  });
  const [debouncedPriceRange] = useDebounce(priceRange, 500);
  const [tag, setTag] = useState(searchParams.get('tag') || null);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    async function fetchCategories() {
        const fetched = await getCategories();
        setCategories(fetched);
    }
    fetchCategories();
  }, []);

  const createQueryString = useCallback(
    (params: Record<string, string | number | null>) => {
      const newSearchParams = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(params)) {
        if (value === null || value === '' || (key === 'category' && value === 'All') || (key === 'subcategory' && value === 'All') || (key === 'priceMin' && value === 0) || (key === 'priceMax' && value === MAX_PRICE)) {
          newSearchParams.delete(key);
        } else {
          newSearchParams.set(key, String(value));
        }
      }
      return newSearchParams.toString();
    },
    [searchParams]
  );

  useEffect(() => {
    // This effect ensures the state is updated if the user navigates directly with URL params
    const currentTag = searchParams.get('tag') || null;
    if (currentTag !== tag) {
        setTag(currentTag);
    }
  }, [searchParams, tag]);

  useEffect(() => {
    const queryString = createQueryString({
        q: debouncedSearchTerm || null,
        category: activeCategory,
        subcategory: activeSubcategory,
        priceMin: debouncedPriceRange[0] > 0 ? debouncedPriceRange[0] : null,
        priceMax: debouncedPriceRange[1] < MAX_PRICE ? debouncedPriceRange[1] : null,
        tag: tag || null,
    });
    // We use replace to avoid adding to the history stack for filter changes
    router.replace(`${pathname}?${queryString}`, { scroll: false });
  }, [debouncedSearchTerm, activeCategory, activeSubcategory, debouncedPriceRange, tag, router, pathname, createQueryString]);


  const handleCategoryChange = (category: string) => {
    setActiveCategory(category);
    setActiveSubcategory('All'); // Reset subcategory when category changes
  };

  const handleSubcategoryChange = (subcategory: string) => {
    setActiveSubcategory(subcategory);
  };

  const selectedCategory = categories.find(c => c.name === activeCategory);

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
        <aside className="md:col-span-1">
            <div className="sticky top-24">
                <h3 className="font-headline text-2xl font-semibold mb-6">Filters</h3>
                <div className="space-y-8">
                     <div>
                        <Label className="text-lg font-semibold mb-4 block">Category</Label>
                        <RadioGroup defaultValue="All" value={activeCategory} onValueChange={handleCategoryChange}>
                             <div className="flex items-center space-x-2">
                                <RadioGroupItem value="All" id="category-All" />
                                <Label htmlFor="category-All">All</Label>
                            </div>
                            {categories.map((category) => (
                                <div key={category._id} className="flex items-center space-x-2">
                                    <RadioGroupItem value={category.name} id={`category-${category.name}`} />
                                    <Label htmlFor={`category-${category.name}`}>{category.name}</Label>
                                </div>
                            ))}
                        </RadioGroup>
                    </div>

                    {selectedCategory && selectedCategory.subcategories.length > 0 && (
                        <div>
                            <Separator className="my-6" />
                            <Label className="text-lg font-semibold mb-4 block">Sub-category</Label>
                             <RadioGroup defaultValue="All" value={activeSubcategory} onValueChange={handleSubcategoryChange}>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="All" id={`subcategory-All`} />
                                    <Label htmlFor={`subcategory-All`}>All</Label>
                                </div>
                                {selectedCategory.subcategories.map(sub => (
                                    <div key={sub.name} className="flex items-center space-x-2">
                                        <RadioGroupItem value={sub.name} id={`subcategory-${sub.name}`} />
                                        <Label htmlFor={`subcategory-${sub.name}`}>{sub.name}</Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>
                    )}


                    <div>
                        <Separator className="my-6" />
                        <Label htmlFor="price-range" className="text-lg font-semibold mb-4 block">Price Range</Label>
                        <Slider
                            id="price-range"
                            min={0}
                            max={MAX_PRICE}
                            step={10}
                            value={priceRange}
                            onValueChange={(value) => setPriceRange(value as [number, number])}
                            className="w-full"
                        />
                         <div className="flex justify-between text-sm text-muted-foreground mt-2">
                            <span>${priceRange[0]}</span>
                            <span>${priceRange[1]}</span>
                        </div>
                    </div>
                </div>
            </div>
        </aside>
        <div className="md:col-span-3">
             <div className="relative w-full mb-8">
                <Input
                    type="search"
                    placeholder="Search for products..."
                    className="pl-10 h-12 text-base"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            </div>
            <Suspense fallback={<p>Loading products...</p>}>
                 <ProductGrid 
                    query={debouncedSearchTerm} 
                    category={activeCategory} 
                    subcategory={activeSubcategory}
                    priceRange={debouncedPriceRange} 
                    tag={tag}
                 />
            </Suspense>
        </div>
    </div>
  );
}

    
