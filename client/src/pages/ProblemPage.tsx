import { useEffect } from 'react';
import { useParams, Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import CodeEditor from '@/components/CodeEditor';
import { 
  Code, 
  ArrowLeft, 
  AlertCircle,
  Trophy
} from 'lucide-react';

interface Problem {
  id: number;
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  timeLimit: number;
  memoryLimit: number;
  tags?: string[];
  contestId?: number;
}

export default function ProblemPage() {
  const { id } = useParams();
  const problemId = parseInt(id as string);
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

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

  const { data: problem, isLoading: problemLoading } = useQuery({
    queryKey: ['/api/problems', problemId],
    enabled: !!problemId,
    retry: false,
  });

  if (authLoading || problemLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading problem...</p>
        </div>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-foreground mb-2">Problem Not Found</h1>
            <p className="text-muted-foreground mb-4">
              The problem you're looking for doesn't exist or has been removed.
            </p>
            <Link href="/">
              <Button>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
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
                <span className="text-primary font-medium">Problem</span>
                {problem.contestId && (
                  <Link href={`/contest/${problem.contestId}`} className="text-muted-foreground hover:text-primary transition-colors">
                    Back to Contest
                  </Link>
                )}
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

      {/* Main Content */}
      <div className="p-6">
        <div className="max-w-7xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center space-x-2 mb-6 text-sm text-muted-foreground">
            <Link href="/" className="hover:text-primary transition-colors">
              Dashboard
            </Link>
            <span>•</span>
            {problem.contestId && (
              <>
                <Link href={`/contest/${problem.contestId}`} className="hover:text-primary transition-colors">
                  Contest #{problem.contestId}
                </Link>
                <span>•</span>
              </>
            )}
            <span className="text-foreground">{problem.title}</span>
          </div>

          {/* Code Editor */}
          <CodeEditor 
            problem={problem} 
            contestId={problem.contestId}
            defaultLanguage="python"
          />
        </div>
      </div>
    </div>
  );
}
