import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Clock, Calendar, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useWebSocket } from '@/hooks/useWebSocket';

interface ContestTimerProps {
  contest: {
    id: number;
    title: string;
    startTime: string;
    endTime: string;
    status: string;
    participantCount: number;
  };
}

export default function ContestTimer({ contest }: ContestTimerProps) {
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [timeString, setTimeString] = useState<string>('00:00:00');
  const [contestStatus, setContestStatus] = useState<string>(contest.status);

  const { isConnected } = useWebSocket({
    onMessage: (message) => {
      if (message.type === 'CONTEST_TIMER') {
        setTimeRemaining(message.data.timeRemaining);
      }
    },
  });

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date().getTime();
      const startTime = new Date(contest.startTime).getTime();
      const endTime = new Date(contest.endTime).getTime();

      let remaining: number;
      let status: string;

      if (now < startTime) {
        // Contest hasn't started yet
        remaining = Math.max(0, startTime - now);
        status = 'upcoming';
      } else if (now >= startTime && now < endTime) {
        // Contest is active
        remaining = Math.max(0, endTime - now);
        status = 'active';
      } else {
        // Contest has ended
        remaining = 0;
        status = 'finished';
      }

      setTimeRemaining(remaining);
      setContestStatus(status);
    };

    // Initial update
    updateTimer();

    // Update every second
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [contest.startTime, contest.endTime]);

  useEffect(() => {
    const formatTime = (ms: number): string => {
      const totalSeconds = Math.floor(ms / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };

    setTimeString(formatTime(timeRemaining));
  }, [timeRemaining]);

  const getStatusColor = () => {
    switch (contestStatus) {
      case 'upcoming':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'active':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'finished':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-muted text-muted-foreground border-muted';
    }
  };

  const getTimerColor = () => {
    if (contestStatus === 'finished') return 'text-red-400';
    if (contestStatus === 'upcoming') return 'text-blue-400';
    if (timeRemaining < 300000) return 'text-red-400'; // Less than 5 minutes
    if (timeRemaining < 1800000) return 'text-yellow-400'; // Less than 30 minutes
    return 'text-green-400';
  };

  const getStatusText = () => {
    switch (contestStatus) {
      case 'upcoming':
        return 'Starts in';
      case 'active':
        return 'Time Remaining';
      case 'finished':
        return 'Contest Ended';
      default:
        return 'Time Remaining';
    }
  };

  return (
    <Card className={`border ${getStatusColor()}`} data-testid="contest-timer">
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-accent" />
            <span className="text-sm font-medium text-foreground">{contestStatus === 'active' ? 'Live Contest' : contest.title}</span>
            <Badge variant="outline" className={getStatusColor()}>
              {contestStatus.toUpperCase()}
            </Badge>
          </div>
          
          <div>
            <div className={`text-2xl font-bold mb-1 ${getTimerColor()}`} data-testid="timer-display">
              {timeString}
            </div>
            <div className="text-xs text-muted-foreground">{getStatusText()}</div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Contest:</span>
              <span className="text-foreground font-medium truncate ml-2">{contest.title}</span>
            </div>
            
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground flex items-center">
                <Users className="w-3 h-3 mr-1" />
                Participants:
              </span>
              <span className="text-foreground font-medium" data-testid="participant-count">
                {contest.participantCount.toLocaleString()}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground flex items-center">
                <Calendar className="w-3 h-3 mr-1" />
                Started:
              </span>
              <span className="text-foreground font-medium">
                {new Date(contest.startTime).toLocaleDateString()} {new Date(contest.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>

          {contestStatus === 'active' && (
            <div className="mt-3 bg-secondary rounded-full h-2 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-accent to-primary h-2 rounded-full transition-all duration-1000"
                style={{
                  width: `${Math.max(0, Math.min(100, ((new Date().getTime() - new Date(contest.startTime).getTime()) / (new Date(contest.endTime).getTime() - new Date(contest.startTime).getTime())) * 100))}%`
                }}
              />
            </div>
          )}

          <div className="flex items-center justify-center pt-2">
            <div className="flex items-center space-x-2 text-xs text-muted-foreground">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></div>
              <span>{isConnected ? 'Live Updates' : 'Disconnected'}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
