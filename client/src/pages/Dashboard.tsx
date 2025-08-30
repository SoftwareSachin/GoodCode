import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { 
  Code, 
  Trophy, 
  Users, 
  Clock, 
  TrendingUp, 
  Calendar,
  Play,
  Star,
  Target,
  Award,
  Plus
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

interface Submission {
  id: number;
  problemId: number;
  language: string;
  status: string;
  createdAt: string;
  problem?: {
    title: string;
    difficulty: string;
  };
}

export default function Dashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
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
  }, [user, isLoading, toast]);

  const { data: contests = [], isLoading: contestsLoading } = useQuery<Contest[]>({
    queryKey: ['/api/contests'],
    retry: false,
  });

  const { data: submissions = [], isLoading: submissionsLoading } = useQuery<Submission[]>({
    queryKey: ['/api/users', user?.id, 'submissions'],
    enabled: !!user?.id,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const getUserDisplayName = () => {
    if (!user) return '';
    const { firstName, lastName, email } = user;
    if (firstName && lastName) return `${firstName} ${lastName}`;
    if (firstName) return firstName;
    if (email) return email.split('@')[0];
    return `User ${user.id.slice(-8)}`;
  };

  const getContestStatus = (contest: Contest) => {
    const now = new Date();
    const start = new Date(contest.startTime);
    const end = new Date(contest.endTime);
    
    if (now < start) return 'upcoming';
    if (now >= start && now < end) return 'active';
    return 'finished';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'upcoming':
        return <Badge variant="secondary">Upcoming</Badge>;
      case 'active':
        return <Badge className="bg-green-500/20 text-green-400">Live</Badge>;
      case 'finished':
        return <Badge variant="outline">Finished</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getSubmissionStatusBadge = (status: string) => {
    switch (status) {
      case 'accepted':
        return <Badge className="bg-green-500/20 text-green-400">Accepted</Badge>;
      case 'wrong_answer':
        return <Badge className="bg-red-500/20 text-red-400">Wrong Answer</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-500/20 text-yellow-400">Pending</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  const activeContests = contests.filter((c: Contest) => getContestStatus(c) === 'active');
  const upcomingContests = contests.filter((c: Contest) => getContestStatus(c) === 'upcoming');
  const acceptedSubmissions = submissions.filter((s: Submission) => s.status === 'accepted');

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
                <Link href="/" className="text-primary font-medium">
                  Dashboard
                </Link>
                <Link href="/contests" className="text-muted-foreground hover:text-primary transition-colors">
                  Browse Contests
                </Link>
                <Link href="/create-contest" className="text-muted-foreground hover:text-primary transition-colors">
                  Create Contest
                </Link>
                <Link href="/admin" className="text-muted-foreground hover:text-primary transition-colors">
                  Admin Panel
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Welcome back, {getUserDisplayName()}!
          </h1>
          <p className="text-muted-foreground">
            Ready to solve some challenging problems and climb the leaderboard?
          </p>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <Card>
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/contests" className="flex-1">
                  <Button variant="outline" className="w-full h-16 flex-col" data-testid="button-browse-contests">
                    <Trophy className="w-6 h-6 mb-2" />
                    Browse All Contests
                  </Button>
                </Link>
                <Link href="/create-contest" className="flex-1">
                  <Button className="w-full h-16 flex-col" data-testid="button-create-contest">
                    <Plus className="w-6 h-6 mb-2" />
                    Create New Contest
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Target className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-solved">
                    {user?.problemsSolved || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Problems Solved</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Award className="w-5 h-5 text-accent" />
                <div>
                  <p className="text-2xl font-bold text-primary" data-testid="stat-rating">
                    {user?.rating || 1200}
                  </p>
                  <p className="text-sm text-muted-foreground">Contest Rating</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-green-400" />
                <div>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-submissions">
                    {submissions.length}
                  </p>
                  <p className="text-sm text-muted-foreground">Total Submissions</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Star className="w-5 h-5 text-yellow-400" />
                <div>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-accuracy">
                    {submissions.length > 0 ? Math.round((acceptedSubmissions.length / submissions.length) * 100) : 0}%
                  </p>
                  <p className="text-sm text-muted-foreground">Accuracy Rate</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Active Contests */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-4">Live Contests</h2>
              {contestsLoading ? (
                <Card>
                  <CardContent className="p-6 text-center">
                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading contests...</p>
                  </CardContent>
                </Card>
              ) : activeContests.length === 0 ? (
                <Card>
                  <CardContent className="p-6 text-center">
                    <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">No Active Contests</h3>
                    <p className="text-muted-foreground mb-4">
                      No contests are currently running. Check back later or create your own!
                    </p>
                    <Link href="/admin">
                      <Button data-testid="button-create-contest">
                        <Play className="w-4 h-4 mr-2" />
                        Create Contest
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {activeContests.map((contest: Contest) => (
                    <Card key={contest.id} className="hover:border-primary/30 transition-colors">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="text-lg font-semibold text-foreground">{contest.title}</h3>
                              {getStatusBadge('active')}
                            </div>
                            <p className="text-muted-foreground mb-3">{contest.description}</p>
                            <div className="flex items-center space-x-4 text-sm">
                              <div className="flex items-center space-x-1">
                                <Users className="w-4 h-4 text-muted-foreground" />
                                <span className="text-muted-foreground">Participants:</span>
                                <span className="text-foreground font-medium">{contest.participantCount}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Clock className="w-4 h-4 text-muted-foreground" />
                                <span className="text-muted-foreground">Ends:</span>
                                <span className="text-foreground font-medium">
                                  {new Date(contest.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <Link href={`/contest/${contest.id}`}>
                            <Button data-testid={`button-join-contest-${contest.id}`}>
                              <Play className="w-4 h-4 mr-2" />
                              Join Contest
                            </Button>
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Contests */}
            {upcomingContests.length > 0 && (
              <div>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Upcoming Contests</h2>
                <div className="space-y-4">
                  {upcomingContests.slice(0, 3).map((contest: Contest) => (
                    <Card key={contest.id} className="hover:border-primary/30 transition-colors">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center space-x-2 mb-1">
                              <h3 className="font-semibold text-foreground">{contest.title}</h3>
                              {getStatusBadge('upcoming')}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Starts: {new Date(contest.startTime).toLocaleDateString()} at{' '}
                              {new Date(contest.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          <Button variant="outline" size="sm" data-testid={`button-remind-contest-${contest.id}`}>
                            <Calendar className="w-4 h-4 mr-2" />
                            Remind Me
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Recent Submissions */}
          <div>
            <h2 className="text-xl font-semibold text-foreground mb-4">Recent Submissions</h2>
            {submissionsLoading ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Loading submissions...</p>
                </CardContent>
              </Card>
            ) : submissions.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <Code className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No Submissions Yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Start solving problems to see your submission history here.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {submissions.slice(0, 10).map((submission: Submission) => (
                  <Card key={submission.id} className="hover:bg-secondary/30 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${
                            submission.status === 'accepted' ? 'bg-green-400' :
                            submission.status === 'pending' ? 'bg-yellow-400' : 'bg-red-400'
                          }`}></div>
                          <span className="font-medium text-foreground text-sm">
                            Problem #{submission.problemId}
                          </span>
                        </div>
                        {getSubmissionStatusBadge(submission.status)}
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{submission.language}</span>
                        <span>{formatTimeAgo(submission.createdAt)}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
