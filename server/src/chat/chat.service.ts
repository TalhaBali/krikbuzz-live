import {
  Injectable,
  HttpException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ChatGateway } from './chat.gateway.js';

@Injectable()
export class ChatService {
  private messageAttempts = new Map<
    string,
    { count: number; startedAt: number }
  >();

  constructor(
  private readonly prisma: PrismaService,
  private readonly chatGateway: ChatGateway,
) {}

  async sendMessage(userId: string, matchId: string, text: string) {
    const cleanText = text?.trim();

    if (!cleanText || cleanText.length > 500) {
      throw new HttpException(
        'Message must contain 1–500 characters',
        HttpStatus.BAD_REQUEST,
      );
    }

    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      throw new NotFoundException('Match not found');
    }

    // Maximum 5 messages in 10 seconds per user
    const now = Date.now();
    const attempt = this.messageAttempts.get(userId);

    if (attempt && now - attempt.startedAt < 10000) {
      if (attempt.count >= 5) {
        throw new HttpException(
          'Too many messages. Please wait.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      attempt.count++;
    } else {
      this.messageAttempts.set(userId, {
        count: 1,
        startedAt: now,
      });
    }

    // Basic moderation placeholder; AI moderation will be integrated separately.
    const blockedWords = ['abusiveword1', 'abusiveword2'];
    const lowerText = cleanText.toLowerCase();

    if (blockedWords.some((word) => lowerText.includes(word))) {
      throw new HttpException(
        'Message rejected by moderation',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const message = await this.prisma.chatMessage.create({
    data: {
        userId,
        matchId,
        text: cleanText,
    },
    select: {
        id: true,
        text: true,
        createdAt: true,
        user: {
        select: {
            id: true,
            name: true,
        },
        },
    },
    });

    this.chatGateway.broadcastMessage(matchId, message);

    return message;

    
  }

  async getMessages(matchId: string) {
    return this.prisma.chatMessage.findMany({
      where: { matchId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        text: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }
}
