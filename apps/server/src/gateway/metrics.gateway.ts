import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards } from '@nestjs/common';
import { SocketAuthGuard } from '../auth/socket-auth.guard.js';
import { socketJoinOrgSchema } from '@realtime/shared';
import { z } from 'zod';

const socketLeaveOrgSchema = z.object({
  orgId: z.string().min(1),
});

const socketPingSchema = z.object({
  ts: z.number().int().positive(),
});

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',').map(o => o.trim()) || ['http://localhost:3000'],
    credentials: true,
  },
  path: '/socket.io',
})
@UseGuards(SocketAuthGuard)
export class MetricsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private connectionCount = 0;

  constructor(private readonly socketAuthGuard: SocketAuthGuard) {}

  getConnectionStats() {
    return {
      connections: this.connectionCount,
      rooms: this.server ? this.server.sockets.adapter.rooms.size : 0,
    };
  }

  async handleConnection(client: Socket) {
    try {
      const user = await this.socketAuthGuard.authenticate(client);
      if (!user) {
        client.emit('unauthorized', { message: 'Authentication required' });
        client.disconnect(true);
        return;
      }
      this.connectionCount++;
      client.data.user = user;
      console.log(`Client connected: ${client.id} (user ${user.id})`);
    } catch {
      client.emit('unauthorized', { message: 'Authentication required' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.connectionCount = Math.max(0, this.connectionCount - 1);
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join:org')
  async handleJoinOrg(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: unknown
  ): Promise<void> {
    const result = socketJoinOrgSchema.safeParse(payload);
    if (!result.success) {
      client.emit('error', { event: 'join:org', message: 'Invalid payload' });
      return;
    }
    const { orgId } = result.data;
    const user = client.data.user;
    if (!user || (user.role !== 'admin' && user.orgId !== orgId)) {
      client.emit('error', { event: 'join:org', message: 'Forbidden' });
      return;
    }
    await client.join(`org:${orgId}`);
    client.emit('connected', { orgId, latency: 0 });
  }

  @SubscribeMessage('leave:org')
  async handleLeaveOrg(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: unknown
  ): Promise<void> {
    const result = socketLeaveOrgSchema.safeParse(payload);
    if (!result.success) {
      client.emit('error', { event: 'leave:org', message: 'Invalid payload' });
      return;
    }
    await client.leave(`org:${result.data.orgId}`);
  }

  @SubscribeMessage('ping')
  async handlePing(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: unknown
  ): Promise<{ ts: number; serverTs: number }> {
    const result = socketPingSchema.safeParse(payload);
    if (!result.success) {
      client.emit('error', { event: 'ping', message: 'Invalid payload' });
      return { ts: 0, serverTs: Date.now() };
    }
    return { ts: result.data.ts, serverTs: Date.now() };
  }

  emitToOrg(orgId: string, event: string, data: unknown) {
    this.server.to(`org:${orgId}`).emit(event, data);
  }
}
