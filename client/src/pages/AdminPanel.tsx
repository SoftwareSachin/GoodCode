import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { insertContestSchema, insertProblemSchema, insertTestCaseSchema } from '@shared/schema';
import { z } from 'zod';
import { 
  Code, 
  Trophy,
  Plus,
  X,
  Save,
  Eye,
  EyeOff,
  Trash2,
  Calendar,
  Clock,
  Target,
  Gavel,
  CheckCircle
} from 'lucide-react';

// Form schemas
const contestFormSchema = insertContestSchema.extend({
  startTime: z.string(),
  endTime: z.string(),
});

const problemFormSchema = insertProblemSchema.extend({
  tags: z.array(z.string()).optional(),
});

const testCaseFormSchema = insertTestCaseSchema;

type ContestFormData = z.infer<typeof contestFormSchema>;
type ProblemFormData = z.infer<typeof problemFormSchema>;
type TestCaseFormData = z.infer<typeof testCaseFormSchema>;

interface TestCase {
  id?: number;
  input: string;
  expectedOutput: string;
  isPublic: boolean;
}

export default function AdminPanel() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'contest' | 'problem'>('contest');
  const [currentProblemId, setCurrentProblemId] = useState<number | null>(null);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [newTag, setNewTag] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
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
  }, [user, authLoading, toast]);

  // Contest form
  const contestForm = useForm<ContestFormData>({
    resolver: zodResolver(contestFormSchema),
    defaultValues: {
      title: '',
      description: '',
      startTime: '',
      endTime: '',
      status: 'upcoming',
    },
  });

  // Problem form
  const problemForm = useForm<ProblemFormData>({
    resolver: zodResolver(problemFormSchema),
    defaultValues: {
      title: '',
      description: '',
      difficulty: 'easy',
      points: 100,
      timeLimit: 2,
      memoryLimit: 256,
      tags: [],
    },
  });

  // Create contest mutation
  const createContestMutation = useMutation({
    mutationFn: async (data: ContestFormData) => {
      const response = await apiRequest('POST', '/api/contests', data);
      return await response.json();
    },
    onSuccess: (contest) => {
      toast({
        title: "Contest created successfully!",
        description: `Contest "${contest.title}" has been created.`,
      });
      contestForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/contests'] });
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
        title: "Failed to create contest",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Create problem mutation
  const createProblemMutation = useMutation({
    mutationFn: async (data: ProblemFormData) => {
      const response = await apiRequest('POST', '/api/problems', {
        ...data,
        tags: tags.length > 0 ? tags : null,
      });
      return await response.json();
    },
    onSuccess: (problem) => {
      setCurrentProblemId(problem.id);
      toast({
        title: "Problem created successfully!",
        description: `Problem "${problem.title}" has been created. Now add test cases.`,
      });
      // Don't reset form yet, keep it for test case creation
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
        title: "Failed to create problem",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Create test case mutation
  const createTestCaseMutation = useMutation({
    mutationFn: async (data: TestCaseFormData) => {
      const response = await apiRequest('POST', `/api/problems/${currentProblemId}/testcases`, data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Test case added successfully!",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to add test case",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onContestSubmit = (data: ContestFormData) => {
    createContestMutation.mutate(data);
  };

  const onProblemSubmit = (data: ProblemFormData) => {
    createProblemMutation.mutate(data);
  };

  const addTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const addTestCase = () => {
    setTestCases([...testCases, { input: '', expectedOutput: '', isPublic: false }]);
  };

  const updateTestCase = (index: number, field: keyof TestCase, value: string | boolean) => {
    const updated = [...testCases];
    updated[index] = { ...updated[index], [field]: value };
    setTestCases(updated);
  };

  const removeTestCase = (index: number) => {
    setTestCases(testCases.filter((_, i) => i !== index));
  };

  const saveTestCase = async (index: number) => {
    const testCase = testCases[index];
    if (!testCase.input.trim() || !testCase.expectedOutput.trim()) {
      toast({
        title: "Invalid test case",
        description: "Both input and expected output are required.",
        variant: "destructive",
      });
      return;
    }

    createTestCaseMutation.mutate({
      input: testCase.input,
      expectedOutput: testCase.expectedOutput,
      isPublic: testCase.isPublic,
    });
  };

  const finalizeProblem = () => {
    problemForm.reset();
    setTags([]);
    setTestCases([]);
    setCurrentProblemId(null);
    toast({
      title: "Problem creation completed!",
      description: "You can now create another problem or contest.",
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-8">
              <Link href="/" className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-r from-primary to-accent rounded-lg flex items-center justify-center">
                  <Code className="w-5 h-5 text-background" />
                </div>
                <span className="text-xl font-bold text-foreground">CodeArena</span>
              </Link>
              <nav className="hidden md:flex space-x-6">
                <Link href="/" className="text-muted-foreground hover:text-primary transition-colors">
                  Dashboard
                </Link>
                <span className="text-primary font-medium">Admin Panel</span>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              <div className="hidden sm:flex items-center space-x-2 bg-secondary px-3 py-2 rounded-lg">
                <Trophy className="h-4 w-4 text-accent" />
                <span className="text-sm text-muted-foreground">Rating:</span>
                <span className="text-sm font-semibold text-foreground">{user?.rating || 1200}</span>
              </div>
              <Button 
                onClick={() => window.location.href = '/api/logout'}
                variant="outline"
                data-testid="button-logout"
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Admin Panel</h1>
          <p className="text-muted-foreground">
            Create and manage contests and problems for the CodeArena platform.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-2 mb-6">
          <Button
            variant={activeTab === 'contest' ? 'default' : 'outline'}
            onClick={() => setActiveTab('contest')}
            data-testid="tab-contest"
          >
            <Calendar className="w-4 h-4 mr-2" />
            Create Contest
          </Button>
          <Button
            variant={activeTab === 'problem' ? 'default' : 'outline'}
            onClick={() => setActiveTab('problem')}
            data-testid="tab-problem"
          >
            <Target className="w-4 h-4 mr-2" />
            Create Problem
          </Button>
        </div>

        {/* Contest Creation */}
        {activeTab === 'contest' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-primary" />
                <span>Create New Contest</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...contestForm}>
                <form onSubmit={contestForm.handleSubmit(onContestSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <FormField
                        control={contestForm.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contest Title</FormLabel>
                            <FormControl>
                              <Input placeholder="Weekly Challenge #47" {...field} data-testid="input-contest-title" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={contestForm.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Test your skills with advanced algorithms..." 
                                rows={4}
                                {...field} 
                                data-testid="input-contest-description"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={contestForm.control}
                        name="status"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Status</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-contest-status">
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="upcoming">Upcoming</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="finished">Finished</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="space-y-4">
                      <FormField
                        control={contestForm.control}
                        name="startTime"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start Time</FormLabel>
                            <FormControl>
                              <Input 
                                type="datetime-local" 
                                {...field} 
                                data-testid="input-start-time"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={contestForm.control}
                        name="endTime"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End Time</FormLabel>
                            <FormControl>
                              <Input 
                                type="datetime-local" 
                                {...field} 
                                data-testid="input-end-time"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={() => contestForm.reset()}>
                      Reset
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createContestMutation.isPending}
                      data-testid="button-create-contest"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {createContestMutation.isPending ? 'Creating...' : 'Create Contest'}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}

        {/* Problem Creation */}
        {activeTab === 'problem' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Target className="w-5 h-5 text-primary" />
                  <span>Create New Problem</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...problemForm}>
                  <form onSubmit={problemForm.handleSubmit(onProblemSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <FormField
                          control={problemForm.control}
                          name="title"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Problem Title</FormLabel>
                              <FormControl>
                                <Input placeholder="Two Sum" {...field} data-testid="input-problem-title" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={problemForm.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Problem Statement</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Given an array of integers..." 
                                  rows={6}
                                  {...field} 
                                  data-testid="input-problem-description"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div>
                          <FormLabel>Tags</FormLabel>
                          <div className="flex flex-wrap gap-2 mb-2">
                            {tags.map((tag) => (
                              <Badge key={tag} variant="secondary" className="flex items-center space-x-1">
                                <span>{tag}</span>
                                <button
                                  type="button"
                                  onClick={() => removeTag(tag)}
                                  className="text-muted-foreground hover:text-foreground"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </Badge>
                            ))}
                          </div>
                          <div className="flex space-x-2">
                            <Input
                              placeholder="Add tag (press Enter)"
                              value={newTag}
                              onChange={(e) => setNewTag(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  addTag();
                                }
                              }}
                              data-testid="input-tag"
                            />
                            <Button type="button" onClick={addTag} size="sm">
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={problemForm.control}
                            name="difficulty"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Difficulty</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger data-testid="select-difficulty">
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="easy">Easy</SelectItem>
                                    <SelectItem value="medium">Medium</SelectItem>
                                    <SelectItem value="hard">Hard</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={problemForm.control}
                            name="points"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Points</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    placeholder="100" 
                                    {...field} 
                                    onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                    data-testid="input-points"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={problemForm.control}
                            name="timeLimit"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Time Limit (seconds)</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    placeholder="2" 
                                    {...field} 
                                    onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                    data-testid="input-time-limit"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={problemForm.control}
                            name="memoryLimit"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Memory Limit (MB)</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    placeholder="256" 
                                    {...field} 
                                    onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                    data-testid="input-memory-limit"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        {/* Judge0 Integration Status */}
                        <Card className="bg-primary/10 border-primary/30">
                          <CardContent className="p-4">
                            <div className="flex items-center space-x-2 mb-2">
                              <Gavel className="w-4 h-4 text-primary" />
                              <span className="text-sm font-medium text-foreground">Judge0 Integration</span>
                              <Badge className="bg-green-500/20 text-green-400 text-xs">Connected</Badge>
                            </div>
                            <div className="text-xs text-muted-foreground space-y-1">
                              <div>• Supported Languages: C++, Java, Python, JavaScript + 60 more</div>
                              <div>• Execution Environment: Secure sandboxed containers</div>
                              <div>• API Status: RapidAPI Integration Ready</div>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    </div>

                    <div className="flex justify-end space-x-2">
                      <Button type="button" variant="outline" onClick={() => problemForm.reset()}>
                        Reset
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={createProblemMutation.isPending || !!currentProblemId}
                        data-testid="button-create-problem"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {createProblemMutation.isPending ? 'Creating...' : 'Create Problem'}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>

            {/* Test Cases Section */}
            {currentProblemId && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Test Cases for Problem #{currentProblemId}</span>
                    <Button onClick={addTestCase} size="sm" data-testid="button-add-test-case">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Test Case
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {testCases.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No test cases added yet</p>
                      <p className="text-sm">Add at least one test case to complete the problem</p>
                    </div>
                  ) : (
                    testCases.map((testCase, index) => (
                      <Card key={index} className="bg-secondary/30">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-medium text-foreground">Test Case {index + 1}</span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateTestCase(index, 'isPublic', !testCase.isPublic)}
                                data-testid={`button-toggle-visibility-${index}`}
                              >
                                {testCase.isPublic ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                                {testCase.isPublic ? 'Public' : 'Hidden'}
                              </Button>
                            </div>
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                onClick={() => saveTestCase(index)}
                                disabled={createTestCaseMutation.isPending}
                                data-testid={`button-save-test-case-${index}`}
                              >
                                <Save className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => removeTestCase(index)}
                                data-testid={`button-remove-test-case-${index}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-medium text-muted-foreground mb-1">Input</label>
                              <Textarea
                                rows={3}
                                value={testCase.input}
                                onChange={(e) => updateTestCase(index, 'input', e.target.value)}
                                placeholder="Enter test input..."
                                className="font-mono text-sm"
                                data-testid={`input-test-case-input-${index}`}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-muted-foreground mb-1">Expected Output</label>
                              <Textarea
                                rows={3}
                                value={testCase.expectedOutput}
                                onChange={(e) => updateTestCase(index, 'expectedOutput', e.target.value)}
                                placeholder="Enter expected output..."
                                className="font-mono text-sm"
                                data-testid={`input-test-case-output-${index}`}
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}

                  {testCases.length > 0 && (
                    <div className="flex justify-end space-x-2 pt-4 border-t border-border">
                      <Button variant="outline" onClick={() => setCurrentProblemId(null)}>
                        Cancel
                      </Button>
                      <Button onClick={finalizeProblem} data-testid="button-finalize-problem">
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Finalize Problem
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
