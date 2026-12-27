import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';

import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  path: '/ws',
  cors: {
    origin: '*',
  },
})
export class BallsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    const matchId = client.handshake.query.matchId;

    if (typeof matchId === 'string') {
      client.join(`match:${matchId}`);
      console.log(`Client connected to match: ${matchId}`);
    } else {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  broadcastBall(matchId: string, ball: any) {
    this.server.to(`match:${matchId}`).emit('ball', {
      type: 'ball',
      seq: ball.seq,
      data: ball,
    });
  }
  broadcastCommentary(matchId: string, ball: any) {
    this.server.to(`match:${matchId}`).emit('commentary', {
      type: 'commentary',
      seq: ball.seq,
      data: ball,
    });
  }
}