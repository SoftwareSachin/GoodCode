import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { storage } from '../storage';

interface WebSocketMessage {
  type: string;
  data: any;
}

interface AuthenticatedWebSocket extends WebSocket {
  userId?: string;
  contestId?: number;
}

export class WebSocketService {
  private wss: WebSocketServer;
  private clients: Map<string, Set<AuthenticatedWebSocket>> = new Map();

  constructor(server: Server) {
    this.wss = new WebSocketServer({ 
      server, 
      path: '/ws',
      verifyClient: (info: { origin: string; secure: boolean; req: any }) => {
        // TODO: Add authentication verification here if needed
        return true;
      }
    });

    this.wss.on('connection', this.handleConnection.bind(this));
  }

  private handleConnection(ws: AuthenticatedWebSocket) {
    console.log('New WebSocket connection established');

    ws.on('message', async (data) => {
      try {
        const message: WebSocketMessage = JSON.parse(data.toString());
        await this.handleMessage(ws, message);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
        this.sendError(ws, 'Invalid message format');
      }
    });

    ws.on('close', () => {
      this.handleDisconnection(ws);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  private async handleMessage(ws: AuthenticatedWebSocket, message: WebSocketMessage) {
    switch (message.type) {
      case 'JOIN_CONTEST':
        await this.handleJoinContest(ws, message.data);
        break;
      case 'LEAVE_CONTEST':
        this.handleLeaveContest(ws);
        break;
      case 'HEARTBEAT':
        this.sendMessage(ws, { type: 'HEARTBEAT_ACK', data: {} });
        break;
      default:
        this.sendError(ws, `Unknown message type: ${message.type}`);
    }
  }

  private async handleJoinContest(ws: AuthenticatedWebSocket, data: { contestId: number; userId: string }) {
    const { contestId, userId } = data;
    
    // Validate contest exists
    const contest = await storage.getContest(contestId);
    if (!contest) {
      this.sendError(ws, 'Contest not found');
      return;
    }

    // Store user context
    ws.userId = userId;
    ws.contestId = contestId;

    // Add to contest room
    const contestKey = `contest_${contestId}`;
    if (!this.clients.has(contestKey)) {
      this.clients.set(contestKey, new Set());
    }
    this.clients.get(contestKey)!.add(ws);

    // Send initial contest data
    await this.sendContestUpdate(contestId);
    
    console.log(`User ${userId} joined contest ${contestId}`);
  }

  private handleLeaveContest(ws: AuthenticatedWebSocket) {
    if (ws.contestId) {
      const contestKey = `contest_${ws.contestId}`;
      const contestClients = this.clients.get(contestKey);
      if (contestClients) {
        contestClients.delete(ws);
        if (contestClients.size === 0) {
          this.clients.delete(contestKey);
        }
      }
    }
  }

  private handleDisconnection(ws: AuthenticatedWebSocket) {
    this.handleLeaveContest(ws);
    console.log('WebSocket connection closed');
  }

  private sendMessage(ws: WebSocket, message: WebSocketMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  private sendError(ws: WebSocket, error: string) {
    this.sendMessage(ws, { type: 'ERROR', data: { error } });
  }

  // Public methods for broadcasting updates
  async sendContestUpdate(contestId: number) {
    const contestKey = `contest_${contestId}`;
    const clients = this.clients.get(contestKey);
    
    if (!clients || clients.size === 0) return;

    try {
      // Get updated leaderboard
      const leaderboard = await storage.getContestLeaderboard(contestId, 50);
      
      // Get contest info
      const contest = await storage.getContest(contestId);
      
      const updateMessage: WebSocketMessage = {
        type: 'CONTEST_UPDATE',
        data: {
          leaderboard,
          contest,
          timestamp: new Date().toISOString(),
        }
      };

      // Broadcast to all clients in contest
      clients.forEach(client => {
        this.sendMessage(client, updateMessage);
      });
    } catch (error) {
      console.error('Error sending contest update:', error);
    }
  }

  async sendSubmissionUpdate(contestId: number, submissionId: number, status: string) {
    const contestKey = `contest_${contestId}`;
    const clients = this.clients.get(contestKey);
    
    if (!clients || clients.size === 0) return;

    const updateMessage: WebSocketMessage = {
      type: 'SUBMISSION_UPDATE',
      data: {
        submissionId,
        status,
        timestamp: new Date().toISOString(),
      }
    };

    clients.forEach(client => {
      this.sendMessage(client, updateMessage);
    });
  }

  async sendContestTimer(contestId: number, timeRemaining: number) {
    const contestKey = `contest_${contestId}`;
    const clients = this.clients.get(contestKey);
    
    if (!clients || clients.size === 0) return;

    const timerMessage: WebSocketMessage = {
      type: 'CONTEST_TIMER',
      data: {
        timeRemaining,
        timestamp: new Date().toISOString(),
      }
    };

    clients.forEach(client => {
      this.sendMessage(client, timerMessage);
    });
  }

  getConnectionCount(contestId: number): number {
    const contestKey = `contest_${contestId}`;
    return this.clients.get(contestKey)?.size || 0;
  }
}

let websocketService: WebSocketService;

export function initializeWebSocket(server: Server): WebSocketService {
  websocketService = new WebSocketService(server);
  return websocketService;
}

export function getWebSocketService(): WebSocketService {
  return websocketService;
}
