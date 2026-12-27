
import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

type Bucket = 'ZERO_TO_FIVE' | 'SIX_TO_TEN' | 'ELEVEN_PLUS';

@Injectable()
export class PredictionsService {
  private readonly logger = new Logger(PredictionsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createPrediction(
    userId: string,
    matchId: string,
    innings: number,
    over: number,
    bucket: Bucket,
  ) {
    if (
      !Number.isInteger(innings) ||
      !Number.isInteger(over) ||
      innings < 1 ||
      innings > 4 ||
      over < 0 ||
      over >= 50
    ) {
      throw new BadRequestException('Invalid innings or over');
    }

    const isExternal = !matchId.startsWith('demo-t20') &&
      !(await this.prisma.match.findUnique({
        where: { id: matchId },
        select: { id: true },
      }));

    if (isExternal) {
      return this.createExternalPrediction(
        userId,
        matchId,
        innings,
        over,
        bucket,
      );
    }

    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match || match.status !== 'LIVE') {
      throw new NotFoundException('Live match not found');
    }

    if (match.format === 'T20' && over >= 20) {
      throw new BadRequestException('Invalid T20 over');
    }

    const ballsStarted = await this.prisma.ball.count({
      where: { matchId, innings, over },
    });

    if (ballsStarted > 0) {
      throw new ConflictException('Prediction is locked for this over');
    }

    try {
      return await this.prisma.prediction.create({
        data: {
          userId,
          matchId,
          innings,
          over,
          bucket,
        },
      });
    } catch (error: unknown) {
      this.handleDatabaseError(error);
    }
  }

  private async createExternalPrediction(
    userId: string,
    externalMatchId: string,
    innings: number,
    over: number,
    bucket: Bucket,
  ) {
    try {
      return await this.prisma.prediction.create({
        data: {
          userId,
          externalMatchId,
          innings,
          over,
          bucket,
        },
      });
    } catch (error: unknown) {
      this.handleDatabaseError(error);
    }
  }

  private handleDatabaseError(error: unknown): never {
    this.logger.error('Prediction database error', error);

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'You have already predicted for this over',
      );
    }

    throw new InternalServerErrorException(
      'Failed to save prediction',
    );
  }

  async getLeaderboard(matchId: string) {
    const internalMatch = await this.prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true },
    });

    const predictions = await this.prisma.prediction.findMany({
      where: internalMatch
        ? { matchId }
        : { externalMatchId: matchId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const leaderboard = new Map<
      string,
      { userId: string; name: string; points: number }
    >();

    for (const prediction of predictions) {
      const existing = leaderboard.get(prediction.userId);

      leaderboard.set(prediction.userId, {
        userId: prediction.userId,
        name: prediction.user.name,
        points: (existing?.points ?? 0) + prediction.points,
      });
    }

    return Array.from(leaderboard.values())
      .sort((a, b) => b.points - a.points)
      .map((entry, index) => ({
        ...entry,
        rank: index + 1,
      }));
  }

  async settleOver(matchId: string, innings: number, over: number) {
    const balls = await this.prisma.ball.findMany({
      where: { matchId, innings, over },
    });

    const totalRuns = balls.reduce(
      (sum, ball) => sum + ball.totalRuns,
      0,
    );

    const actualBucket: Bucket =
      totalRuns <= 5
        ? 'ZERO_TO_FIVE'
        : totalRuns <= 10
          ? 'SIX_TO_TEN'
          : 'ELEVEN_PLUS';

    const bucketOrder: Bucket[] = [
      'ZERO_TO_FIVE',
      'SIX_TO_TEN',
      'ELEVEN_PLUS',
    ];

    const actualIndex = bucketOrder.indexOf(actualBucket);

    const predictions = await this.prisma.prediction.findMany({
      where: { matchId, innings, over },
      select: {
        id: true,
        bucket: true,
      },
    });

    for (const prediction of predictions) {
      const predictedIndex = bucketOrder.indexOf(prediction.bucket);

      const points =
        predictedIndex === actualIndex
          ? 10
          : Math.abs(predictedIndex - actualIndex) === 1
            ? 3
            : 0;

      await this.prisma.prediction.update({
        where: { id: prediction.id },
        data: { points },
      });
    }

    this.logger.log(
      `Over settled: innings=${innings}, over=${over}, runs=${totalRuns}, predictions=${predictions.length}`,
    );

    return {
      matchId,
      innings,
      over,
      totalRuns,
      actualBucket,
      predictionsScored: predictions.length,
    };
  }
}
