import { io } from 'socket.io-client';

const socket = io('http://localhost:3001', {
  path: '/ws',
  query: {
    matchId: 'demo',
  },
});

socket.on('connect', () => {
  console.log('Connected to Krikbuzz Live!');
});

socket.on('ball', (event) => {
  console.log('LIVE BALL:', event);
});

socket.on('connect_error', (error) => {
  console.log('Connection error:', error.message);
});