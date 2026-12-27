
import {
  Injectable,
  HttpException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { ChatGateway } from './chat.gateway.js';
import { AiService } from '../ai/ai.service.js';

@Injectable()
export class ChatService {
  private messageAttempts = new Map<
    string,
    { count: number; startedAt: number }
  >();

  private askAttempts = new Map<
    string,
    { count: number; startedAt: number }
  >();

  constructor(
    private readonly prisma: PrismaService,
    private readonly chatGateway: ChatGateway,
    private readonly aiService: AiService,
  ) {}

  private validateMessage(userId: string, text: string) {
    const cleanText = text?.trim();

    if (!cleanText || cleanText.length > 500) {
      throw new HttpException(
        'Message must contain 1–500 characters',
        HttpStatus.BAD_REQUEST,
      );
    }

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

    const blockedWords = ['abusiveword1', 'abusiveword2'];
    const lowerText = cleanText.toLowerCase();

    if (blockedWords.some(word => lowerText.includes(word))) {
      throw new HttpException(
        'Message rejected by moderation',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    return cleanText;
  }

  private validateQuestion(userId: string, question: string) {
    const cleanQuestion = question?.trim();

    if (!cleanQuestion || cleanQuestion.length > 500) {
      throw new HttpException(
        'Question must contain 1–500 characters',
        HttpStatus.BAD_REQUEST,
      );
    }

    const now = Date.now();
    const attempt = this.askAttempts.get(userId);

    if (attempt && now - attempt.startedAt < 60000) {
      if (attempt.count >= 5) {
        throw new HttpException(
          'Too many AI questions. Please wait a minute.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      attempt.count++;
    } else {
      this.askAttempts.set(userId, {
        count: 1,
        startedAt: now,
      });
    }

    return cleanQuestion;
  }

  // Existing chat methods

  async sendMessage(userId: string, matchId: string, text: string) {
    const cleanText = this.validateMessage(userId, text);

    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      throw new NotFoundException('Match not found');
    }

    const message = await this.prisma.chatMessage.create({
      data: { userId, matchId, text: cleanText },
      select: {
        id: true,
        text: true,
        createdAt: true,
        user: {
          select: { id: true, name: true },
        },
      },
    });

    this.chatGateway.broadcastMessage(matchId, message);
    return message;
  }

  async getMessages(matchId: string) {
    const messages = await this.prisma.chatMessage.findMany({
      where: { matchId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        text: true,
        createdAt: true,
        user: {
          select: { id: true, name: true },
        },
      },
    });

    return messages.reverse();
  }

  async sendExternalMessage(
    userId: string,
    externalMatchId: string,
    text: string,
  ) {
    const cleanText = this.validateMessage(userId, text);

    if (!externalMatchId?.trim()) {
      throw new HttpException(
        'External match ID is required',
        HttpStatus.BAD_REQUEST,
      );
    }

    const message = await this.prisma.chatMessage.create({
      data: {
        userId,
        externalMatchId,
        text: cleanText,
      },
      select: {
        id: true,
        text: true,
        createdAt: true,
        user: {
          select: { id: true, name: true },
        },
      },
    });

    this.chatGateway.broadcastMessage(externalMatchId, message);
    return message;
  }

  async getExternalMessages(externalMatchId: string) {
    const messages = await this.prisma.chatMessage.findMany({
      where: { externalMatchId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        text: true,
        createdAt: true,
        user: {
          select: { id: true, name: true },
        },
      },
    });

    return messages.reverse();
  }

  // New: Ask AI about a database-backed match

  async askMatch(
    userId: string,
    matchId: string,
    question: string,
  ) {
    const cleanQuestion = this.validateQuestion(userId, question);

    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      throw new NotFoundException('Match not found');
    }

    const balls = await this.prisma.ball.findMany({
      where: { matchId },
      orderBy: { seq: 'desc' },
      take: 12,
    });

    const inningsData = await Promise.all(
      [1, 2].map(async innings => {
        const inningsBalls = await this.prisma.ball.findMany({
          where: { matchId, innings },
        });

        const runs = inningsBalls.reduce(
          (sum, ball) => sum + ball.totalRuns,
          0,
        );

        const wickets = inningsBalls.filter(
          ball => ball.isWicket,
        ).length;

        const legalBalls = inningsBalls.filter(
          ball => ball.isLegal,
        ).length;

        return {
          innings,
          runs,
          wickets,
          overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
        };
      }),
    );

    const matchContext = JSON.stringify({
      match: {
        title: match.title,
        teamA: match.teamA,
        teamB: match.teamB,
        format: match.format,
        status: match.status,
      },
      innings: inningsData,
      recentDeliveries: balls.reverse().map(ball => ({
        innings: ball.innings,
        over: ball.over,
        ballInOver: ball.ballInOver,
        batsman: ball.batsman,
        bowler: ball.bowler,
        batsmanRuns: ball.batsmanRuns,
        totalRuns: ball.totalRuns,
        isWicket: ball.isWicket,
        wicketType: ball.wicketType,
        isLegal: ball.isLegal,
      })),
    });

    const answer = await this.aiService.askMatch(
      cleanQuestion,
      matchContext,
    );

    return { answer };
  }

  // New: Ask AI about an external match using data
  // already available in the frontend. No provider API call.

  async askExternalMatch(
    userId: string,
    externalMatchId: string,
    question: string,
    matchContext: unknown,
  ) {
    const cleanQuestion = this.validateQuestion(userId, question);

    if (!externalMatchId?.trim()) {
      throw new HttpException(
        'External match ID is required',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (
      !matchContext ||
      typeof matchContext !== 'object' ||
      Array.isArray(matchContext)
    ) {
      throw new HttpException(
        'Match context is required',
        HttpStatus.BAD_REQUEST,
      );
    }

    const contextString = JSON.stringify(matchContext);

    if (contextString.length > 12000) {
      throw new HttpException(
        'Match context is too large',
        HttpStatus.BAD_REQUEST,
      );
    }

    const answer = await this.aiService.askMatch(
      cleanQuestion,
      contextString,
    );

    return { answer };
  }
}
