"use client";

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getAIStylistRecommendation } from '@/app/actions';
import type { AIStylistRecommendationOutput } from '@/ai/flows/ai-stylist';

const formSchema = z.object({
  preferences: z.string().min(10, {
    message: "Please describe your style preferences in a bit more detail.",
  }).max(500),
  clothingItem: z.string().optional(),
});

export default function AIStylistForm() {
  const [result, setResult] = useState<AIStylistRecommendationOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      preferences: "",
      clothingItem: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setError(null);
    setResult(null);

    const response = await getAIStylistRecommendation(values);

    if (response.success && response.data) {
      setResult(response.data);
    } else {
      setError(response.error || 'Something went wrong.');
    }
    setIsLoading(false);
  }

  return (
    <div className="w-full">
      <Card className="text-left shadow-xl border-accent border-2">
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="preferences"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-bold text-lg">Your Style Profile</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., 'I love a minimalist, neutral look for casual weekends. I prefer natural fabrics like cotton and linen.'"
                        className="resize-none"
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="clothingItem"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-bold">Specific Item (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., 'A classic white t-shirt' or 'black leather jacket'" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isLoading} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground text-lg py-6">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Styling...
                  </>
                ) : (
                   <>
                    <Sparkles className="mr-2 h-5 w-5" />
                    Get My Recommendation
                   </>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {error && (
        <Card className="mt-6 bg-destructive/10 border-destructive text-destructive-foreground">
            <CardHeader>
                <CardTitle>Error</CardTitle>
            </CardHeader>
            <CardContent>
                <p>{error}</p>
            </CardContent>
        </Card>
      )}

      {result && (
        <div className="mt-8 space-y-6 text-left">
            <Card className="bg-primary/5 border-primary">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl text-primary">AI Reasoning</CardTitle>
                    <CardDescription>How the AI interpreted your request.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-foreground/80">{result.reasoning}</p>
                </CardContent>
            </Card>
            <Card className="bg-accent/5 border-accent">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl text-accent-foreground" style={{color: 'hsl(var(--accent))'}}>Your Style Recommendation</CardTitle>
                    <CardDescription>Here's a look curated just for you.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="whitespace-pre-wrap">{result.recommendation}</p>
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  );
}
