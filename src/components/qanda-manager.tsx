'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, HelpCircle, User, Calendar, Send, Eye, EyeOff } from 'lucide-react';
import {
    getAllQuestionsAction,
    answerQuestionAction,
    setQuestionVisibilityAction,
} from '@/app/actions';
import { type QAndA } from '@/services/qanda-service';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import Link from 'next/link';

const answerSchema = z.object({
  answer: z.string().min(10, 'Your answer must be at least 10 characters long.'),
});

function AnswerForm({ question, onAnswered }: { question: QAndA; onAnswered: () => void }) {
    const { toast } = useToast();
    const form = useForm<z.infer<typeof answerSchema>>({
        resolver: zodResolver(answerSchema),
        defaultValues: { answer: question.answer || '' },
    });

    const onSubmit = async (values: z.infer<typeof answerSchema>) => {
        const result = await answerQuestionAction(question._id, values.answer);
        if (result.success) {
            toast({
                title: 'Answer Submitted!',
                description: 'The answer has been saved.',
            });
            onAnswered();
        } else {
            toast({
                variant: 'destructive',
                title: 'Submission Failed',
                description: result.error,
            });
        }
    };
    
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
                <FormField
                    control={form.control}
                    name="answer"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel className="font-semibold">Your Answer</FormLabel>
                            <FormControl>
                                <Textarea placeholder="Type your answer here..." {...field} rows={3} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <Send className="mr-2 h-4 w-4" /> {question.answer ? 'Update Answer' : 'Submit Answer'}
                </Button>
            </form>
        </Form>
    );
}


function VisibilityToggle({ question, onVisibilityChanged }: { question: QAndA, onVisibilityChanged: () => void}) {
    const { toast } = useToast();
    const [isToggling, setIsToggling] = useState(false);

    const handleToggle = async (isPublic: boolean) => {
        if (!question.answer) {
            toast({
                variant: 'destructive',
                title: 'Cannot make public',
                description: 'You must answer a question before making it public.',
            });
            return;
        }
        setIsToggling(true);
        const result = await setQuestionVisibilityAction(question._id, isPublic);
        if (result.success) {
            toast({
                title: 'Visibility Updated',
                description: `Question is now ${isPublic ? 'public' : 'private'}.`,
            });
            onVisibilityChanged();
        } else {
            toast({
                variant: 'destructive',
                title: 'Update Failed',
                description: result.error,
            });
        }
        setIsToggling(false);
    }
    
    return (
        <div className="flex items-center space-x-2">
            {isToggling ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                <Switch
                    id={`visibility-${question._id}`}
                    checked={question.isPublic}
                    onCheckedChange={handleToggle}
                    disabled={!question.answer}
                />
            )}
            <Label htmlFor={`visibility-${question._id}`} className="flex items-center gap-2">
                {question.isPublic ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                {question.isPublic ? 'Public' : 'Private'}
            </Label>
        </div>
    )
}


export default function QAndAManager() {
  const [questions, setQuestions] = useState<QAndA[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchQuestions = async () => {
    setLoading(true);
    const fetchedQuestions = await getAllQuestionsAction();
    setQuestions(fetchedQuestions);
    setLoading(false);
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Q&amp;A Management</CardTitle>
          <CardDescription>Review and answer customer questions.</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center p-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  if (questions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Q&amp;A Management</CardTitle>
          <CardDescription>Review and answer customer questions.</CardDescription>
        </CardHeader>
        <CardContent className="py-8 text-center text-muted-foreground">
          <HelpCircle className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-4">No questions have been asked yet.</p>
        </CardContent>
      </Card>
    );
  }

  const unansweredQuestions = questions.filter(q => !q.answer);
  const answeredQuestions = questions.filter(q => q.answer);

  return (
    <div className="space-y-8">
        <Card>
            <CardHeader>
                <CardTitle>Unanswered Questions</CardTitle>
                <CardDescription>These questions are waiting for your response. Answer them to help your customers.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {unansweredQuestions.length > 0 ? (
                    unansweredQuestions.map(q => (
                        <Card key={q._id} className="bg-secondary/30">
                            <CardHeader>
                                <CardTitle className="text-base font-normal">{q.question}</CardTitle>
                                <CardDescription className="text-xs flex flex-wrap gap-x-4">
                                    <span>From: {q.questionByUserName}</span>
                                    <span>On: {new Date(q.questionedAt).toLocaleDateString()}</span>
                                    <span>Product: <Link href={`/products/${q.productId}`} className="underline hover:text-primary">{q.productName}</Link></span>
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <AnswerForm question={q} onAnswered={fetchQuestions} />
                            </CardContent>
                        </Card>
                    ))
                ) : (
                    <p className="text-muted-foreground text-sm">No unanswered questions. Great job!</p>
                )}
            </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Answered Questions</CardTitle>
                <CardDescription>These are questions you've already answered. You can edit your answers or change their visibility.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {answeredQuestions.length > 0 ? (
                    answeredQuestions.map(q => (
                       <Card key={q._id} className="bg-secondary/30">
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <div className="flex-grow">
                                        <CardTitle className="text-base font-normal">
                                            <span className="font-semibold text-primary">Q:</span> {q.question}
                                        </CardTitle>
                                        <CardDescription className="text-xs mt-1">
                                            From: {q.questionByUserName} on {new Date(q.questionedAt).toLocaleDateString()} for <Link href={`/products/${q.productId}`} className="underline hover:text-primary">{q.productName}</Link>
                                        </CardDescription>
                                    </div>
                                    <VisibilityToggle question={q} onVisibilityChanged={fetchQuestions} />
                                </div>
                            </CardHeader>
                            <CardContent>
                               <AnswerForm question={q} onAnswered={fetchQuestions} />
                            </CardContent>
                        </Card>
                    ))
                ) : (
                     <p className="text-muted-foreground text-sm">No questions have been answered yet.</p>
                )}
            </CardContent>
        </Card>
    </div>
  );
}
