
'use client';
import ProductManager from "@/components/product-manager";
import CategoryManager from "@/components/category-manager";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ProductsPage() {
    return (
        <Tabs defaultValue="products" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="products">Products</TabsTrigger>
                <TabsTrigger value="categories">Categories</TabsTrigger>
            </TabsList>
            <TabsContent value="products" className="mt-6">
                <ProductManager />
            </TabsContent>
            <TabsContent value="categories" className="mt-6">
                <CategoryManager />
            </TabsContent>
        </Tabs>
    );
}
