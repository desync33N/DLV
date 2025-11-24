
import { getBlogPostBySlug } from '@/services/blog-service';
import { notFound } from 'next/navigation';
import Header from '@/components/header';
import Footer from '@/components/footer';
import Image from 'next/image';
import { Calendar, User } from 'lucide-react';
import { format } from 'date-fns';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import ReactMarkdown from 'react-markdown';

export default async function BlogPostPage({ params }: { params: { slug: string } }) {
    const post = await getBlogPostBySlug(params.slug);

    if (!post) {
        notFound();
    }

    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow container mx-auto px-4 py-12">
                <article className="max-w-3xl mx-auto">
                    <header className="mb-8">
                        <h1 className="font-headline text-4xl md:text-5xl font-bold mb-4">{post.title}</h1>
                        <div className="flex items-center space-x-4 text-muted-foreground text-sm">
                            <div className="flex items-center gap-2">
                                <User className="h-4 w-4" />
                                <span>{post.authorName}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                <time dateTime={post.createdAt.toISOString()}>
                                    {format(new Date(post.createdAt), 'PPP')}
                                </time>
                            </div>
                        </div>
                    </header>
                    
                    <div className="relative aspect-video w-full rounded-lg overflow-hidden mb-8 shadow-lg">
                        <Image
                            src={post.imageUrl}
                            alt={post.title}
                            fill
                            className="object-cover"
                            priority
                            data-ai-hint={post.hint}
                        />
                    </div>

                    <div className="prose prose-lg max-w-none">
                       <ReactMarkdown
                         components={{
                            h1: ({node, ...props}) => <h1 className="font-headline text-3xl font-bold my-4" {...props} />,
                            h2: ({node, ...props}) => <h2 className="font-headline text-2xl font-bold my-4" {...props} />,
                            h3: ({node, ...props}) => <h3 className="font-headline text-xl font-bold my-4" {...props} />,
                            p: ({node, ...props}) => <p className="leading-relaxed my-4" {...props} />,
                            a: ({node, ...props}) => <a className="text-primary hover:underline" {...props} />,
                            ul: ({node, ...props}) => <ul className="list-disc pl-5 my-4 space-y-2" {...props} />,
                            ol: ({node, ...props}) => <ol className="list-decimal pl-5 my-4 space-y-2" {...props} />,
                            blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-primary pl-4 italic text-muted-foreground my-4" {...props} />,
                         }}
                       >
                         {post.content}
                       </ReactMarkdown>
                    </div>
                </article>
            </main>
            <Footer />
        </div>
    );
}

export const revalidate = 3600; // Revalidate every hour
