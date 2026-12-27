
import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';

import { Request } from 'express';
import { PredictionsService } from './predictions.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    role: string;
  };
}

@Controller('api/matches/:id')
export class PredictionsController {
  constructor(
    private readonly predictionsService: PredictionsService,
  ) {}

  @Post('predictions')
  @UseGuards(JwtAuthGuard)
  createPrediction(
    @Param('id') matchId: string,
    @Req() req: AuthenticatedRequest,
    @Body()
    body: {
      innings: number;
      over: number;
      bucket: string;
    },
  ) {
    const validBuckets = [
      'ZERO_TO_FIVE',
      'SIX_TO_TEN',
      'ELEVEN_PLUS',
    ];

    if (!validBuckets.includes(body.bucket)) {
      throw new BadRequestException('Invalid prediction bucket');
    }

    if (
      !Number.isInteger(body.innings) ||
      !Number.isInteger(body.over)
    ) {
      throw new BadRequestException('Invalid innings or over');
    }

    return this.predictionsService.createPrediction(
      req.user.userId,
      matchId,
      body.innings,
      body.over,
      body.bucket as
        | 'ZERO_TO_FIVE'
        | 'SIX_TO_TEN'
        | 'ELEVEN_PLUS',
    );
  }

  @Get('leaderboard')
  getLeaderboard(@Param('id') matchId: string) {
    return this.predictionsService.getLeaderboard(matchId);
  }
}
