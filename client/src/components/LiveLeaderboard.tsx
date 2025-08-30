import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trophy, Users } from 'lucide-react';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useAuth } from '@/hooks/useAuth';

interface LeaderboardEntry {
  id: number;
  userId: string;
  score: number;
  rank: number;
  problemsSolved: number;
  lastSubmissionTime: string | null;
  user: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    profileImageUrl: string | null;
  };
}

interface LiveLeaderboardProps {
  contestId: number;
  initialData?: LeaderboardEntry[];
}

export default function LiveLeaderboard({ contestId, initialData = [] }: LiveLeaderboardProps) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(initialData);
  const [connectionCount, setConnectionCount] = useState(0);
  const { user } = useAuth();

  const { isConnected, joinContest, leaveContest } = useWebSocket({
    onMessage: (message) => {
      if (message.type === 'CONTEST_UPDATE') {
        setLeaderboard(message.data.leaderboard || []);
      }
    },
    onConnect: () => {
      if (user?.id) {
        joinContest(contestId, user.id);
      }
    },
    onDisconnect: () => {
      leaveContest();
    },
  });

  useEffect(() => {
    if (isConnected && user?.id) {
      joinContest(contestId, user.id);
    }

    return () => {
      leaveContest();
    };
  }, [isConnected, contestId, user?.id]);

  const getRankBadgeColor = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-background';
    if (rank === 2) return 'bg-gradient-to-r from-gray-300 to-gray-500 text-background';
    if (rank === 3) return 'bg-gradient-to-r from-orange-400 to-orange-600 text-background';
    return 'bg-muted text-muted-foreground';
  };

  const formatTime = (timestamp: string | null) => {
    if (!timestamp) return '';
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

  const getUserDisplayName = (entry: LeaderboardEntry) => {
    const { firstName, lastName, email } = entry.user;
    if (firstName && lastName) return `${firstName} ${lastName}`;
    if (firstName) return firstName;
    if (email) return email.split('@')[0];
    return `User ${entry.userId.slice(-8)}`;
  };

  const isCurrentUser = (entry: LeaderboardEntry) => {
    return user?.id === entry.userId;
  };

  return (
    <Card data-testid="live-leaderboard">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Trophy className="w-5 h-5 text-primary" />
            <span>Live Leaderboard</span>
          </CardTitle>
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></div>
            <span>{isConnected ? 'Live Updates' : 'Disconnected'}</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {leaderboard.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No participants yet</p>
            <p className="text-sm">Be the first to join this contest!</p>
          </div>
        ) : (
          <>
            {leaderboard.slice(0, 10).map((entry) => (
              <div
                key={entry.id}
                className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
                  isCurrentUser(entry) 
                    ? 'bg-accent/10 border border-accent/30' 
                    : 'hover:bg-secondary/30'
                }`}
                data-testid={`leaderboard-entry-${entry.rank}`}
              >
                <div className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm ${getRankBadgeColor(entry.rank)}`}>
                  {entry.rank}
                </div>
                
                <img
                  src={entry.user.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${entry.userId}`}
                  alt="User avatar"
                  className="w-8 h-8 rounded-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${entry.userId}`;
                  }}
                />
                
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-foreground truncate flex items-center space-x-2">
                    <span data-testid={`username-${entry.rank}`}>{getUserDisplayName(entry)}</span>
                    {isCurrentUser(entry) && <Badge variant="outline" className="text-xs">You</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatTime(entry.lastSubmissionTime)}
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="font-bold text-primary" data-testid={`score-${entry.rank}`}>{entry.score}</div>
                  <div className="text-xs text-muted-foreground" data-testid={`solved-${entry.rank}`}>
                    {entry.problemsSolved}/6
                  </div>
                </div>
              </div>
            ))}

            {leaderboard.length > 10 && (
              <div className="pt-4 border-t border-border">
                <button className="w-full text-center text-sm text-muted-foreground hover:text-primary transition-colors">
                  View Full Leaderboard ({leaderboard.length} participants)
                </button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
