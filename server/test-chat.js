
import { io } from 'socket.io-client';

const socket = io('http://localhost:3001', {
  path: '/ws',
  query: {
    matchId: 'demo',
  },
});

socket.on('connect', () => {
  console.log('Chat socket connected:', socket.id);
});

socket.on('chat:message', (message) => {
  console.log('New chat message received:', message);
});

socket.on('connect_error', (error) => {
  console.log('Connection error:', error.message);
});
