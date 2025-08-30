import { useState } from 'react';
import { Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { 
  Trophy, 
  Users, 
  Clock, 
  Calendar,
  Play,
  ArrowLeft,
  Plus,
  Search,
  Filter,
  Share2
} from 'lucide-react';

interface Contest {
  id: number;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  status: string;
  participantCount: number;
  createdBy: string;
}

export default function BrowseContests() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: contests = [], isLoading } = useQuery<Contest[]>({
    queryKey: ['/api/contests'],
    retry: false,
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
      }
    },
  });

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

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const shareContest = async (contestId: number, title: string) => {
    const contestUrl = `${window.location.origin}/contest/${contestId}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Contest: ${title}`,
          text: `Join the coding contest: ${title}`,
          url: contestUrl,
        });
      } catch (error) {
        // User cancelled sharing
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(contestUrl);
        toast({
          title: "Link Copied",
          description: "Contest link has been copied to clipboard!",
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to copy link to clipboard",
          variant: "destructive",
        });
      }
    }
  };

  // Filter contests based on search term and status
  const filteredContests = contests.filter((contest) => {
    const matchesSearch = contest.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         contest.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const contestStatus = getContestStatus(contest);
    const matchesStatus = statusFilter === 'all' || contestStatus === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Group contests by status
  const activeContests = filteredContests.filter(contest => getContestStatus(contest) === 'active');
  const upcomingContests = filteredContests.filter(contest => getContestStatus(contest) === 'upcoming');
  const finishedContests = filteredContests.filter(contest => getContestStatus(contest) === 'finished');

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading contests...</p>
        </div>
      </div>
    );
  }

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
                  Dashboard
                </Button>
              </Link>
              <div className="flex items-center space-x-2">
                <Trophy className="w-6 h-6 text-primary" />
                <h1 className="text-xl font-bold text-foreground">Browse Contests</h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/create-contest">
                <Button size="sm" data-testid="button-create-contest">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Contest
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
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search contests by title or description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    data-testid="input-search-contests"
                  />
                </div>
              </div>
              <div className="sm:w-48">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger data-testid="select-status-filter">
                    <div className="flex items-center">
                      <Filter className="w-4 h-4 mr-2" />
                      <SelectValue placeholder="Filter by status" />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Contests</SelectItem>
                    <SelectItem value="active">Live Contests</SelectItem>
                    <SelectItem value="upcoming">Upcoming</SelectItem>
                    <SelectItem value="finished">Finished</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Live Contests */}
        {activeContests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
              <Play className="w-6 h-6 text-green-400" />
              Live Contests
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeContests.map((contest) => (
                <ContestCard key={contest.id} contest={contest} onShare={shareContest} />
              ))}
            </div>
          </div>
        )}

        {/* Upcoming Contests */}
        {upcomingContests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
              <Calendar className="w-6 h-6 text-blue-400" />
              Upcoming Contests
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingContests.map((contest) => (
                <ContestCard key={contest.id} contest={contest} onShare={shareContest} />
              ))}
            </div>
          </div>
        )}

        {/* Previous Contests */}
        {finishedContests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
              <Trophy className="w-6 h-6 text-muted-foreground" />
              Previous Contests
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {finishedContests.map((contest) => (
                <ContestCard key={contest.id} contest={contest} onShare={shareContest} />
              ))}
            </div>
          </div>
        )}

        {/* No contests found */}
        {filteredContests.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <Trophy className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No contests found</h3>
              <p className="text-muted-foreground mb-6">
                {searchTerm || statusFilter !== 'all' 
                  ? 'Try adjusting your search or filters' 
                  : 'No contests are available at the moment'
                }
              </p>
              <Link href="/create-contest">
                <Button data-testid="button-create-first-contest">
                  <Plus className="w-4 h-4 mr-2" />
                  Create the First Contest
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}

interface ContestCardProps {
  contest: Contest;
  onShare: (contestId: number, title: string) => void;
}

function ContestCard({ contest, onShare }: ContestCardProps) {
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

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const status = getContestStatus(contest);

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg line-clamp-2">{contest.title}</CardTitle>
          {getStatusBadge(status)}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground line-clamp-3">
          {contest.description || 'No description available'}
        </p>
        
        <div className="space-y-2">
          <div className="flex items-center text-sm text-muted-foreground">
            <Calendar className="w-4 h-4 mr-2" />
            <span>Starts: {formatDateTime(contest.startTime)}</span>
          </div>
          <div className="flex items-center text-sm text-muted-foreground">
            <Clock className="w-4 h-4 mr-2" />
            <span>Ends: {formatDateTime(contest.endTime)}</span>
          </div>
          <div className="flex items-center text-sm text-muted-foreground">
            <Users className="w-4 h-4 mr-2" />
            <span>{contest.participantCount} participants</span>
          </div>
        </div>

        <div className="flex space-x-2">
          <Link href={`/contest/${contest.id}`} className="flex-1">
            <Button className="w-full" size="sm" data-testid={`button-view-contest-${contest.id}`}>
              {status === 'active' ? 'Join Contest' : 'View Contest'}
            </Button>
          </Link>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => onShare(contest.id, contest.title)}
            data-testid={`button-share-contest-${contest.id}`}
          >
            <Share2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}