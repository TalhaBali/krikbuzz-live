import { Controller, Get, Param, Query } from '@nestjs/common';
import { BallsService } from './balls.service.js';

@Controller('api/matches/:id/balls')
export class BallsController {
  constructor(private readonly ballsService: BallsService) {}

  @Get()
  getBalls(
    @Param('id') matchId: string,
    @Query('since') since?: string,
  ) {
    return this.ballsService.getBalls(matchId, Number(since) || 0);
  }
}