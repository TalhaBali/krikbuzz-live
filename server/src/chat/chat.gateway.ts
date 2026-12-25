
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  path: '/ws',
  cors: {
    origin: '*',
  },
})
export class ChatGateway {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    const matchId = client.handshake.query.matchId;

    if (typeof matchId === 'string') {
      client.join(`chat:${matchId}`);
    }
  }

  @SubscribeMessage('chat:send')
  handleChatMessage(
    @MessageBody() data: { matchId: string; text: string },
    @ConnectedSocket() client: Socket,
  ) {
    // The authenticated HTTP API is the only message-writing path.
    // This event is not used to save or broadcast unverified messages.
    client.emit('chat:error', {
      message: 'Send messages through the authenticated chat API.',
    });
  }

  broadcastMessage(matchId: string, message: any) {
    this.server.to(`chat:${matchId}`).emit('chat:message', message);
  }
}
