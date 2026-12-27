
import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { BallsGateway } from './balls.gateway.js';
import { PredictionsService } from '../predictions/predictions.service.js';
import { AiService } from '../ai/ai.service.js';

@Injectable()
export class BallsService implements OnModuleInit, OnModuleDestroy {
  private timer: ReturnType<typeof setInterval> | undefined;
  private isGenerating = false;

  // Gemini request control
  private lastCommentaryRequest = 0;
  private commentaryInProgress = false;
  private readonly COMMENTARY_INTERVAL = 15_000;

  private readonly logger = new Logger(BallsService.name);
  private readonly MAX_OVERS = 20;
  private readonly MAX_WICKETS = 10;

  constructor(
    private readonly prisma: PrismaService,
    private readonly ballsGateway: BallsGateway,
    private readonly predictionsService: PredictionsService,
    private readonly aiService: AiService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      void this.simulateNextBall('demo-t20').catch(error => {
        this.logger.error('Simulator interval error', error);
      });
    }, 3000);

    this.logger.log('T20 simulator started');
  }

  private stopSimulator() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
      this.logger.log('T20 simulator stopped');
    }
  }

  onModuleDestroy() {
    this.stopSimulator();
  }

  async simulateNextBall(matchId: string) {
    if (this.isGenerating) return;

    this.isGenerating = true;

    try {
      const match = await this.prisma.match.findUnique({
        where: { id: matchId },
      });

      if (!match || match.status !== 'LIVE') return;

      const firstInningsBalls = await this.prisma.ball.findMany({
        where: { matchId, innings: 1 },
      });

      const firstRuns = firstInningsBalls.reduce(
        (sum, ball) => sum + ball.totalRuns,
        0,
      );

      const firstLegalBalls = firstInningsBalls.filter(
        ball => ball.isLegal,
      ).length;

      const firstWickets = firstInningsBalls.filter(
        ball => ball.isWicket,
      ).length;

      const firstInningsFinished =
        firstLegalBalls >= this.MAX_OVERS * 6 ||
        firstWickets >= this.MAX_WICKETS;

      const innings = firstInningsFinished ? 2 : 1;

      const inningsBalls =
        innings === 1
          ? firstInningsBalls
          : await this.prisma.ball.findMany({
              where: { matchId, innings: 2 },
            });

      const legalBallCount = inningsBalls.filter(
        ball => ball.isLegal,
      ).length;

      const wicketCount = inningsBalls.filter(
        ball => ball.isWicket,
      ).length;

      const currentRuns = inningsBalls.reduce(
        (sum, ball) => sum + ball.totalRuns,
        0,
      );

      const lastBall = await this.prisma.ball.findFirst({
        where: { matchId },
        orderBy: { seq: 'desc' },
      });

      const target = firstRuns + 1;

      const inningsFinished =
        legalBallCount >= this.MAX_OVERS * 6 ||
        wicketCount >= this.MAX_WICKETS ||
        (innings === 2 && currentRuns >= target);

      if (inningsFinished) {
        if (innings === 2) {
          await this.prisma.match.update({
            where: { id: matchId },
            data: { status: 'COMPLETED' },
          });

          this.stopSimulator();

          this.logger.log('T20 match completed');
        }

        return;
      }

      const outcomes = [0, 0, 1, 1, 1, 2, 2, 4, 4, 6];

      const isWicket = Math.random() < 0.04;
      const isWide = !isWicket && Math.random() < 0.05;

      const batsmanRuns =
        isWicket || isWide
          ? 0
          : outcomes[Math.floor(Math.random() * outcomes.length)];

      const extraRuns = isWide ? 1 : 0;
      const isLegal = !isWide;

      const ball = await this.prisma.ball.create({
        data: {
          matchId,
          seq: (lastBall?.seq ?? 0) + 1,
          innings,
          over: Math.floor(legalBallCount / 6),
          ballInOver: (legalBallCount % 6) + 1,
          batsman: innings === 1 ? 'Virat Kohli' : 'David Warner',
          bowler: innings === 1 ? 'Pat Cummins' : 'Jasprit Bumrah',
          batsmanRuns,
          extraRuns,
          totalRuns: batsmanRuns + extraRuns,
          isWicket,
          wicketType: isWicket ? 'bowled' : null,
          isLegal,
        },
      });

      // Broadcast ball immediately.
      this.ballsGateway.broadcastBall(matchId, ball);

      // Generate commentary without blocking the simulator.
      void this.generateAndBroadcastCommentary(matchId, ball);

      const updatedRuns = currentRuns + ball.totalRuns;
      const updatedWickets = wicketCount + (isWicket ? 1 : 0);
      const updatedLegalBalls = legalBallCount + (isLegal ? 1 : 0);

      const inningsNowFinished =
        updatedWickets >= this.MAX_WICKETS ||
        updatedLegalBalls >= this.MAX_OVERS * 6 ||
        (innings === 2 && updatedRuns >= target);

      const overFinished = isLegal && ball.ballInOver === 6;

      if (overFinished || (inningsNowFinished && !overFinished)) {
        await this.predictionsService.settleOver(
          matchId,
          innings,
          ball.over,
        );
      }

      if (inningsNowFinished && innings === 2) {
        await this.prisma.match.update({
          where: { id: matchId },
          data: { status: 'COMPLETED' },
        });

        this.stopSimulator();

        this.logger.log(
          `Match completed. ${match.teamA}: ${firstRuns}, ${match.teamB}: ${updatedRuns}`,
        );
      }

      if (inningsNowFinished && innings === 1) {
        this.logger.log(
          `${match.teamA} innings completed: ${updatedRuns} runs`,
        );
      }

      this.logger.log(
        `Innings ${innings} | Ball #${ball.seq} | ${ball.totalRuns} run(s)`,
      );

      return ball;
    } catch (error) {
      this.logger.error('Ball simulation failed', error);
      throw error;
    } finally {
      this.isGenerating = false;
    }
  }

  
private async generateAndBroadcastCommentary(
  matchId: string,
  ball: {
    id: string;
    seq: number;
    innings: number;
    over: number;
    ballInOver: number;
    batsman: string;
    bowler: string;
    batsmanRuns: number;
    totalRuns: number;
    isWicket: boolean;
    wicketType: string | null;
  },
) {
  // First save fallback commentary for every delivery.
  const fallback = this.generateFallbackCommentary(ball);

  try {
    const fallbackBall = await this.prisma.ball.update({
      where: { id: ball.id },
      data: { commentary: fallback },
    });

    this.ballsGateway.broadcastCommentary(matchId, fallbackBall);

    this.logger.log(
      `Fallback commentary saved for ball #${ball.seq}`,
    );
  } catch (error) {
    this.logger.error(
      `Fallback commentary failed for ball #${ball.seq}`,
      error,
    );
    return;
  }

  // Avoid overlapping Gemini requests.
  if (this.commentaryInProgress) return;

  const now = Date.now();

  // Maximum one Gemini request every 15 seconds.
  if (
    now - this.lastCommentaryRequest <
    this.COMMENTARY_INTERVAL
  ) {
    return;
  }

  this.lastCommentaryRequest = now;
  this.commentaryInProgress = true;

  try {
    const commentary =
      await this.aiService.generateCommentary(ball);

    if (!commentary) return;

    const updatedBall = await this.prisma.ball.update({
      where: { id: ball.id },
      data: { commentary },
    });

    this.ballsGateway.broadcastCommentary(matchId, updatedBall);

    this.logger.log(
      `AI commentary generated for ball #${ball.seq}`,
    );
  } catch (error) {
    this.logger.error(
      `AI commentary failed for ball #${ball.seq}; fallback retained`,
      error,
    );
  } finally {
    this.commentaryInProgress = false;
  }
}

private generateFallbackCommentary(ball: {
    innings: number;
    over: number;
    ballInOver: number;
    batsman: string;
    bowler: string;
    batsmanRuns: number;
    totalRuns: number;
    isWicket: boolean;
  }): string {
    const over = `${ball.over + 1}.${ball.ballInOver}`;

    if (ball.isWicket) {
      return `WICKET! ${ball.bowler} dismisses ${ball.batsman} at ${over}. A crucial breakthrough!`;
    }

    if (ball.totalRuns === 6) {
      return `SIX! ${ball.batsman} launches the ball over the boundary at ${over}.`;
    }

    if (ball.totalRuns === 4) {
      return `FOUR! ${ball.batsman} finds the boundary with a brilliant shot at ${over}.`;
    }

    if (ball.totalRuns > ball.batsmanRuns) {
      return `Extras added! ${ball.totalRuns} run(s) come from the delivery at ${over}.`;
    }

    if (ball.totalRuns === 0) {
      return `Dot ball! ${ball.bowler} keeps ${ball.batsman} scoreless at ${over}.`;
    }

    return `${ball.batsman} takes ${ball.totalRuns} run(s) off ${ball.bowler} at ${over}.`;
  }


  async getBalls(matchId: string, since = 0) {
    return this.prisma.ball.findMany({
      where: {
        matchId,
        seq: { gt: since },
      },
      orderBy: { seq: 'asc' },
    });
  }
}
