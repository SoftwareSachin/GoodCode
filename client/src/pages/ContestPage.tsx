import { useEffect, useState } from 'react';
import { useParams, Link } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { apiRequest, queryClient } from '@/lib/queryClient';
import ContestTimer from '@/components/ContestTimer';
import LiveLeaderboard from '@/components/LiveLeaderboard';
import { 
  Code, 
  Clock, 
  MemoryStick, 
  CheckCircle, 
  AlertCircle,
  Trophy,
  Users,
  Calendar,
  ArrowLeft,
  Play
} from 'lucide-react';

interface Contest {
  id: number;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  status: string;
  participantCount: number;
}

interface Problem {
  id: number;
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  timeLimit: number;
  memoryLimit: number;
  tags?: string[];
  solvedCount: number;
}

export default function ContestPage() {
  const { id } = useParams();
  const contestId = parseInt(id as string);
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [hasJoined, setHasJoined] = useState(false);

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

  const { data: contest, isLoading: contestLoading } = useQuery({
    queryKey: ['/api/contests', contestId],
    enabled: !!contestId,
    retry: false,
  });

  const { data: problems = [], isLoading: problemsLoading } = useQuery({
    queryKey: ['/api/contests', contestId, 'problems'],
    enabled: !!contestId,
    retry: false,
  });

  const { data: leaderboard = [], isLoading: leaderboardLoading } = useQuery({
    queryKey: ['/api/contests', contestId, 'leaderboard'],
    enabled: !!contestId,
    retry: false,
  });

  const joinContestMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', `/api/contests/${contestId}/join`, {});
      return await response.json();
    },
    onSuccess: () => {
      setHasJoined(true);
      toast({
        title: "Successfully joined contest!",
        description: "You can now participate in this contest.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/contests', contestId] });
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
        title: "Failed to join contest",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (authLoading || contestLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading contest...</p>
        </div>
      </div>
    );
  }

  if (!contest) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-foreground mb-2">Contest Not Found</h1>
            <p className="text-muted-foreground mb-4">
              The contest you're looking for doesn't exist or has been removed.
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

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'medium':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'hard':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-muted text-muted-foreground border-muted';
    }
  };

  const getContestStatus = () => {
    const now = new Date();
    const start = new Date(contest.startTime);
    const end = new Date(contest.endTime);
    
    if (now < start) return 'upcoming';
    if (now >= start && now < end) return 'active';
    return 'finished';
  };

  const contestStatus = getContestStatus();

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
                <span className="text-primary font-medium">Contest</span>
                <Link href="/admin" className="text-muted-foreground hover:text-primary transition-colors">
                  Create
                </Link>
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

      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* Sidebar */}
        <aside className="w-80 bg-card border-r border-border hidden lg:block">
          <div className="p-6 space-y-6">
            {/* Contest Timer */}
            <ContestTimer contest={contest} />

            {/* Join Contest Button */}
            {!hasJoined && contestStatus !== 'finished' && (
              <Button
                onClick={() => joinContestMutation.mutate()}
                disabled={joinContestMutation.isPending}
                className="w-full bg-primary text-primary-foreground hover:opacity-90"
                data-testid="button-join-contest"
              >
                <Users className="w-4 h-4 mr-2" />
                {joinContestMutation.isPending ? 'Joining...' : 'Join Contest'}
              </Button>
            )}

            {/* Quick Stats */}
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Contest Info</h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center p-2 bg-secondary/50 rounded">
                  <span className="text-sm text-muted-foreground">Problems</span>
                  <span className="text-sm font-semibold text-foreground">{problems.length}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-secondary/50 rounded">
                  <span className="text-sm text-muted-foreground">Participants</span>
                  <span className="text-sm font-semibold text-primary">{contest.participantCount}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-secondary/50 rounded">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <Badge variant={contestStatus === 'active' ? 'default' : 'secondary'}>
                    {contestStatus.toUpperCase()}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-hidden">
          <div className="p-6 space-y-6">
            {/* Contest Header */}
            <Card>
              <CardHeader>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between space-y-4 lg:space-y-0">
                  <div>
                    <CardTitle className="text-3xl mb-2" data-testid="contest-title">{contest.title}</CardTitle>
                    <p className="text-muted-foreground mb-4">{contest.description}</p>
                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4 text-primary" />
                        <span className="text-muted-foreground">Participants:</span>
                        <span className="font-semibold text-foreground" data-testid="participant-count">
                          {contest.participantCount.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Code className="w-4 h-4 text-accent" />
                        <span className="text-muted-foreground">Problems:</span>
                        <span className="font-semibold text-foreground">{problems.length}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Duration:</span>
                        <span className="font-semibold text-foreground">
                          {Math.round((new Date(contest.endTime).getTime() - new Date(contest.startTime).getTime()) / (1000 * 60 * 60))} hours
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>
            </Card>

            {/* Problems and Leaderboard Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {/* Problems List */}
              <div className="xl:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-foreground">Contest Problems</h2>
                  <div className="flex items-center space-x-2">
                    <Button variant="secondary" size="sm">All</Button>
                    <Button variant="outline" size="sm">Attempted</Button>
                    <Button variant="outline" size="sm">Solved</Button>
                  </div>
                </div>

                {problemsLoading ? (
                  <Card>
                    <CardContent className="p-6 text-center">
                      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                      <p className="text-muted-foreground">Loading problems...</p>
                    </CardContent>
                  </Card>
                ) : problems.length === 0 ? (
                  <Card>
                    <CardContent className="p-6 text-center">
                      <Code className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <h3 className="text-lg font-semibold text-foreground mb-2">No Problems Available</h3>
                      <p className="text-muted-foreground">
                        Problems for this contest haven't been added yet.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {problems.map((problem: Problem, index: number) => (
                      <Card key={problem.id} className="hover:border-primary/30 transition-colors cursor-pointer" data-testid={`problem-card-${index}`}>
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3 mb-2">
                                <h3 className="text-lg font-semibold text-foreground">
                                  {String.fromCharCode(65 + index)}. {problem.title}
                                </h3>
                                <Badge className={getDifficultyColor(problem.difficulty)}>
                                  {problem.difficulty}
                                </Badge>
                              </div>
                              <p className="text-muted-foreground mb-3 line-clamp-2">{problem.description}</p>
                              <div className="flex items-center space-x-4 text-sm">
                                <div className="flex items-center space-x-1">
                                  <Clock className="w-4 h-4 text-muted-foreground" />
                                  <span className="text-muted-foreground">Time:</span>
                                  <span className="text-foreground">{problem.timeLimit}s</span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  <MemoryStick className="w-4 h-4 text-muted-foreground" />
                                  <span className="text-muted-foreground">Memory:</span>
                                  <span className="text-foreground">{problem.memoryLimit}MB</span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  <CheckCircle className="w-4 h-4 text-green-400" />
                                  <span className="text-green-400">{problem.solvedCount} solved</span>
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-primary">{problem.points}</div>
                              <div className="text-xs text-muted-foreground">points</div>
                            </div>
                          </div>
                          
                          {problem.tags && problem.tags.length > 0 && (
                            <div className="flex items-center justify-between">
                              <div className="flex space-x-2">
                                {problem.tags.slice(0, 3).map((tag) => (
                                  <Badge key={tag} variant="secondary" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                              <Link href={`/problem/${problem.id}`}>
                                <Button size="sm" data-testid={`button-solve-${index}`}>
                                  <Play className="w-4 h-4 mr-2" />
                                  Solve
                                </Button>
                              </Link>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Leaderboard */}
              <div>
                <LiveLeaderboard contestId={contestId} initialData={leaderboard} />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
