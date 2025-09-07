import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import winston from 'winston';

// Setup logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) => {
      return `${timestamp} [WS-${level.toUpperCase()}]: ${message}`;
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/websocket.log' })
  ]
});

interface WebSocketClient {
  id: string;
  userId?: string;
  conversationId?: string;
  ws: WebSocket;
  lastPing: Date;
}

interface ChatMessage {
  type: 'thinking' | 'message' | 'error' | 'status';
  data: any;
  timestamp: Date;
  conversationId?: string;
}

export class WebSocketService {
  private wss: WebSocketServer | null = null;
  private clients: Map<string, WebSocketClient> = new Map();
  private conversationClients: Map<string, Set<string>> = new Map();

  constructor() {
    logger.info('🔌 WebSocket Service initialized');
  }

  /**
   * Initialize WebSocket server
   */
  initialize(server: Server) {
    this.wss = new WebSocketServer({ 
      server,
      path: '/ws/chat'
    });

    this.wss.on('connection', (ws, request) => {
      const clientId = this.generateClientId();
      const url = new URL(request.url || '', `http://${request.headers.host}`);
      const userId = url.searchParams.get('userId');
      const conversationId = url.searchParams.get('conversationId');

      const client: WebSocketClient = {
        id: clientId,
        userId: userId || undefined,
        conversationId: conversationId || undefined,
        ws,
        lastPing: new Date()
      };

      this.clients.set(clientId, client);

      // Add to conversation group if specified
      if (conversationId) {
        if (!this.conversationClients.has(conversationId)) {
          this.conversationClients.set(conversationId, new Set());
        }
        this.conversationClients.get(conversationId)!.add(clientId);
      }

      logger.info(`🔗 Client connected: ${clientId} (User: ${userId}, Conversation: ${conversationId})`);

      // Send welcome message
      this.sendToClient(clientId, {
        type: 'status',
        data: { 
          status: 'connected', 
          clientId,
          message: 'Connected to chat WebSocket' 
        },
        timestamp: new Date()
      });

      // Handle messages from client
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleClientMessage(clientId, message);
        } catch (error) {
          logger.error(`❌ Error parsing message from ${clientId}: ${error}`);
          this.sendToClient(clientId, {
            type: 'error',
            data: { error: 'Invalid message format' },
            timestamp: new Date()
          });
        }
      });

      // Handle client disconnect
      ws.on('close', () => {
        this.handleClientDisconnect(clientId);
      });

      // Handle errors
      ws.on('error', (error) => {
        logger.error(`❌ WebSocket error for client ${clientId}: ${error}`);
        this.handleClientDisconnect(clientId);
      });

      // Setup ping/pong for connection health
      ws.on('pong', () => {
        const client = this.clients.get(clientId);
        if (client) {
          client.lastPing = new Date();
        }
      });
    });

    // Setup periodic ping to check connection health
    setInterval(() => {
      this.pingClients();
    }, 30000); // Ping every 30 seconds

    logger.info('🚀 WebSocket server initialized on /ws/chat');
  }

  /**
   * Handle messages from clients
   */
  private handleClientMessage(clientId: string, message: any) {
    const client = this.clients.get(clientId);
    if (!client) return;

    logger.info(`📨 Message from ${clientId}: ${message.type}`);

    switch (message.type) {
      case 'ping':
        this.sendToClient(clientId, {
          type: 'pong',
          data: { timestamp: new Date() },
          timestamp: new Date()
        });
        break;

      case 'join_conversation':
        this.joinConversation(clientId, message.conversationId);
        break;

      case 'leave_conversation':
        this.leaveConversation(clientId, message.conversationId);
        break;

      default:
        logger.warn(`⚠️ Unknown message type from ${clientId}: ${message.type}`);
    }
  }

  /**
   * Handle client disconnect
   */
  private handleClientDisconnect(clientId: string) {
    const client = this.clients.get(clientId);
    if (!client) return;

    logger.info(`🔌 Client disconnected: ${clientId}`);

    // Remove from conversation groups
    if (client.conversationId) {
      const conversationClients = this.conversationClients.get(client.conversationId);
      if (conversationClients) {
        conversationClients.delete(clientId);
        if (conversationClients.size === 0) {
          this.conversationClients.delete(client.conversationId);
        }
      }
    }

    // Remove client
    this.clients.delete(clientId);
  }

  /**
   * Join a conversation
   */
  private joinConversation(clientId: string, conversationId: string) {
    const client = this.clients.get(clientId);
    if (!client) return;

    // Leave current conversation if any
    if (client.conversationId) {
      this.leaveConversation(clientId, client.conversationId);
    }

    // Join new conversation
    client.conversationId = conversationId;
    
    if (!this.conversationClients.has(conversationId)) {
      this.conversationClients.set(conversationId, new Set());
    }
    this.conversationClients.get(conversationId)!.add(clientId);

    logger.info(`👥 Client ${clientId} joined conversation ${conversationId}`);

    this.sendToClient(clientId, {
      type: 'status',
      data: { 
        status: 'joined_conversation', 
        conversationId,
        message: `Joined conversation ${conversationId}` 
      },
      timestamp: new Date()
    });
  }

  /**
   * Leave a conversation
   */
  private leaveConversation(clientId: string, conversationId: string) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const conversationClients = this.conversationClients.get(conversationId);
    if (conversationClients) {
      conversationClients.delete(clientId);
      if (conversationClients.size === 0) {
        this.conversationClients.delete(conversationId);
      }
    }

    if (client.conversationId === conversationId) {
      client.conversationId = undefined;
    }

    logger.info(`👋 Client ${clientId} left conversation ${conversationId}`);
  }

  /**
   * Send message to specific client
   */
  sendToClient(clientId: string, message: ChatMessage) {
    const client = this.clients.get(clientId);
    if (!client || client.ws.readyState !== WebSocket.OPEN) {
      return false;
    }

    try {
      client.ws.send(JSON.stringify(message));
      return true;
    } catch (error) {
      logger.error(`❌ Error sending message to ${clientId}: ${error}`);
      this.handleClientDisconnect(clientId);
      return false;
    }
  }

  /**
   * Send message to all clients in a conversation
   */
  sendToConversation(conversationId: string, message: ChatMessage) {
    const conversationClients = this.conversationClients.get(conversationId);
    if (!conversationClients) {
      logger.warn(`⚠️ No clients found for conversation ${conversationId}`);
      return 0;
    }

    let sentCount = 0;
    conversationClients.forEach(clientId => {
      if (this.sendToClient(clientId, { ...message, conversationId })) {
        sentCount++;
      }
    });

    logger.info(`📤 Sent message to ${sentCount} clients in conversation ${conversationId}`);
    return sentCount;
  }

  /**
   * Send thinking process update
   */
  sendThinkingUpdate(conversationId: string, step: string, detail?: string) {
    this.sendToConversation(conversationId, {
      type: 'thinking',
      data: {
        step,
        detail,
        timestamp: new Date().toISOString()
      },
      timestamp: new Date()
    });
  }

  /**
   * Send streaming message update
   */
  sendStreamingMessage(conversationId: string, content: string, isComplete: boolean = false) {
    this.sendToConversation(conversationId, {
      type: 'message',
      data: {
        content,
        isComplete,
        timestamp: new Date().toISOString()
      },
      timestamp: new Date()
    });
  }

  /**
   * Send error message
   */
  sendError(conversationId: string, error: string, details?: any) {
    this.sendToConversation(conversationId, {
      type: 'error',
      data: {
        error,
        details,
        timestamp: new Date().toISOString()
      },
      timestamp: new Date()
    });
  }

  /**
   * Ping all clients to check connection health
   */
  private pingClients() {
    const now = new Date();
    const staleClients: string[] = [];

    this.clients.forEach((client, clientId) => {
      const timeSinceLastPing = now.getTime() - client.lastPing.getTime();
      
      if (timeSinceLastPing > 60000) { // 1 minute
        staleClients.push(clientId);
      } else if (client.ws.readyState === WebSocket.OPEN) {
        try {
          client.ws.ping();
        } catch (error) {
          staleClients.push(clientId);
        }
      } else {
        staleClients.push(clientId);
      }
    });

    // Remove stale clients
    staleClients.forEach(clientId => {
      logger.info(`🧹 Removing stale client: ${clientId}`);
      this.handleClientDisconnect(clientId);
    });

    if (this.clients.size > 0) {
      logger.info(`💓 Pinged ${this.clients.size} active clients, removed ${staleClients.length} stale clients`);
    }
  }

  /**
   * Generate unique client ID
   */
  private generateClientId(): string {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get connection statistics
   */
  getStats() {
    return {
      totalClients: this.clients.size,
      activeConversations: this.conversationClients.size,
      conversationDetails: Array.from(this.conversationClients.entries()).map(([id, clients]) => ({
        conversationId: id,
        clientCount: clients.size
      }))
    };
  }

  /**
   * Shutdown WebSocket server
   */
  shutdown() {
    if (this.wss) {
      logger.info('🔌 Shutting down WebSocket server...');
      
      // Close all client connections
      this.clients.forEach((client, clientId) => {
        this.sendToClient(clientId, {
          type: 'status',
          data: { status: 'server_shutdown', message: 'Server is shutting down' },
          timestamp: new Date()
        });
        client.ws.close();
      });

      this.wss.close();
      this.clients.clear();
      this.conversationClients.clear();
      
      logger.info('✅ WebSocket server shutdown complete');
    }
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();