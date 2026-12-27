
import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MatchesService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.prisma.match.upsert({
      where: { id: 'demo-t20' },
      update: {},
      create: {
        id: 'demo-t20',
        title: 'Krikbuzz Live T20',
        teamA: 'India',
        teamB: 'Australia',
        format: 'T20',
        status: 'LIVE',
      },
    });

    const first = await this.calculateInnings('demo-t20', 1);
    const second = await this.calculateInnings('demo-t20', 2);

    const firstFinished =
      first.legalBalls >= 120 || first.wickets >= 10;

    const secondStarted =
      second.legalBalls > 0 || second.wickets > 0;

    if (firstFinished && !secondStarted) {
      await this.prisma.match.update({
        where: { id: 'demo-t20' },
        data: { status: 'LIVE' },
      });
    }

    if (
      secondStarted &&
      (second.runs >= first.runs + 1 ||
        second.legalBalls >= 120 ||
        second.wickets >= 10)
    ) {
      await this.prisma.match.update({
        where: { id: 'demo-t20' },
        data: { status: 'COMPLETED' },
      });
    }
  }

  async getAllMatches() {
    const matches = await this.prisma.match.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return Promise.all(
      matches.map(async match => {
        const scoreboard =
          match.status === 'UPCOMING'
            ? null
            : await this.getScoreboard(match.id);

        return {
          ...match,
          scoreboard,
        };
      }),
    );
  }

  private async calculateInnings(matchId: string, innings: number) {
    const balls = await this.prisma.ball.findMany({
      where: { matchId, innings },
    });

    const runs = balls.reduce(
      (sum, ball) => sum + ball.totalRuns,
      0,
    );

    const wickets = balls.filter(
      ball => ball.isWicket,
    ).length;

    const legalBalls = balls.filter(
      ball => ball.isLegal,
    ).length;

    const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

    const runRate =
      legalBalls > 0 ? (runs / legalBalls) * 6 : 0;

    return {
      runs,
      wickets,
      legalBalls,
      overs,
      runRate: Number(runRate.toFixed(2)),
    };
  }

  async getScoreboard(matchId: string) {
    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      return { message: 'Match not found' };
    }

    const first = await this.calculateInnings(matchId, 1);
    const second = await this.calculateInnings(matchId, 2);

    const firstFinished =
      first.legalBalls >= 120 || first.wickets >= 10;

    const target = first.runs + 1;

    const chaseWon =
      second.runs >= target && firstFinished;

    const secondFinished =
      second.legalBalls >= 120 || second.wickets >= 10;

    const matchCompleted =
      chaseWon || (firstFinished && secondFinished);

    const currentInnings = firstFinished ? 2 : 1;
    const current = currentInnings === 1 ? first : second;

    let result: string | null = null;
    let winner: string | null = null;

    if (matchCompleted) {
      if (chaseWon) {
        winner = match.teamB;
        result = `${match.teamB} won by ${10 - second.wickets} wickets`;
      } else if (first.runs > second.runs) {
        winner = match.teamA;
        result = `${match.teamA} won by ${first.runs - second.runs} runs`;
      } else if (first.runs === second.runs) {
        result = 'Match tied';
      } else {
        winner = match.teamB;
        result = `${match.teamB} won by ${10 - second.wickets} wickets`;
      }

      if (match.status !== 'COMPLETED') {
        await this.prisma.match.update({
          where: { id: matchId },
          data: { status: 'COMPLETED' },
        });
      }
    }

    return {
      matchId,
      team: currentInnings === 1 ? match.teamA : match.teamB,
      opponent: currentInnings === 1 ? match.teamB : match.teamA,
      innings: currentInnings,
      status: matchCompleted ? 'COMPLETED' : match.status,
      runs: current.runs,
      wickets: current.wickets,
      overs: current.overs,
      legalBalls: current.legalBalls,
      runRate: current.runRate,
      firstInnings: first,
      secondInnings: second,
      target,
      requiredRuns: Math.max(0, target - second.runs),
      winner,
      result,
    };
  }
}
