
import { getPublishedBlogPosts, BlogPost } from '@/services/blog-service';
import Header from '@/components/header';
import Footer from '@/components/footer';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Newspaper } from 'lucide-react';
import { format } from 'date-fns';

function BlogCard({ post }: { post: BlogPost }) {
    return (
        <Link href={`/blog/${post.slug}`} className="block group">
            <Card className="overflow-hidden shadow-lg transition-transform duration-300 ease-in-out hover:-translate-y-2 hover:shadow-2xl h-full flex flex-col">
                <CardContent className="p-0 flex-grow flex flex-col">
                    <div className="relative h-60 w-full">
                        <Image
                            src={post.imageUrl}
                            alt={post.title}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                            data-ai-hint={post.hint}
                        />
                    </div>
                    <div className="p-6 bg-card flex-grow flex flex-col justify-between">
                        <div>
                            <h3 className="font-headline text-xl font-semibold mt-1 mb-2">{post.title}</h3>
                            <p className="text-sm text-muted-foreground mb-4">{post.excerpt}</p>
                        </div>
                        <div className="text-xs text-muted-foreground">
                            <span>By {post.authorName} on {format(new Date(post.createdAt), 'PPP')}</span>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </Link>
    );
}


export default async function BlogIndexPage() {
    const posts = await getPublishedBlogPosts();

    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow container mx-auto px-4 py-12">
                <div className="text-center mb-12">
                    <h1 className="font-headline text-5xl font-bold">Our Blog</h1>
                    <p className="text-lg text-muted-foreground mt-4">Insights, stories, and style tips from the DLV team.</p>
                </div>
                
                {posts.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {posts.map(post => <BlogCard key={post._id} post={post} />)}
                    </div>
                ) : (
                    <div className="text-center text-muted-foreground py-16">
                        <Newspaper className="mx-auto h-16 w-16 text-gray-400" />
                        <p className="mt-6 text-xl">No articles published yet.</p>
                        <p className="mt-2">Check back soon for updates!</p>
                    </div>
                )}
            </main>
            <Footer />
        </div>
    );
}

export const revalidate = 3600; // Revalidate every hour
