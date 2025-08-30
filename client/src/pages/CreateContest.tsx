import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { apiRequest } from '@/lib/queryClient';
import { insertContestSchema } from '@shared/schema';
import { z } from 'zod';
import { ArrowLeft, Trophy, Calendar, Plus } from 'lucide-react';

// Form schema for contest creation
const contestFormSchema = insertContestSchema.extend({
  startTime: z.string(),
  endTime: z.string(),
});

type ContestFormData = z.infer<typeof contestFormSchema>;

export default function CreateContest() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  const form = useForm<ContestFormData>({
    resolver: zodResolver(contestFormSchema),
    defaultValues: {
      title: '',
      description: '',
      startTime: '',
      endTime: '',
      status: 'upcoming',
    },
  });

  const createContestMutation = useMutation({
    mutationFn: async (data: ContestFormData) => {
      return await apiRequest('/api/contests', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: (contest) => {
      toast({
        title: "Contest Created",
        description: `Contest "${contest.title}" has been created successfully!`,
      });
      setLocation(`/contest/${contest.id}`);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create contest",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ContestFormData) => {
    createContestMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <Button variant="ghost" size="sm" data-testid="button-back">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div className="flex items-center space-x-2">
                <Trophy className="w-6 h-6 text-primary" />
                <h1 className="text-xl font-bold text-foreground">Create Contest</h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/contests">
                <Button variant="outline" size="sm" data-testid="button-browse-contests">
                  Browse Contests
                </Button>
              </Link>
              <Button 
                onClick={() => window.location.href = '/api/logout'}
                variant="outline" 
                size="sm"
                data-testid="button-logout"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Create New Contest
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contest Title</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter contest title"
                          data-testid="input-contest-title"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe your contest..."
                          rows={4}
                          data-testid="input-contest-description"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="startTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Time</FormLabel>
                        <FormControl>
                          <Input 
                            type="datetime-local"
                            data-testid="input-contest-start-time"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="endTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>End Time</FormLabel>
                        <FormControl>
                          <Input 
                            type="datetime-local"
                            data-testid="input-contest-end-time"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex justify-end space-x-4">
                  <Link href="/">
                    <Button type="button" variant="outline" data-testid="button-cancel">
                      Cancel
                    </Button>
                  </Link>
                  <Button 
                    type="submit" 
                    disabled={createContestMutation.isPending}
                    data-testid="button-create-contest"
                  >
                    {createContestMutation.isPending ? 'Creating...' : 'Create Contest'}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Next Steps
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>After creating your contest, you can:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Add problems to your contest</li>
                <li>Share the contest link with participants</li>
                <li>Monitor live submissions and leaderboard</li>
                <li>Manage contest settings and timing</li>
              </ul>
              <p className="text-xs mt-4">
                <strong>Note:</strong> Contests need at least one problem before participants can join.
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}