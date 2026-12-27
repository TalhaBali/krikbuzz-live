
import {
  Controller,
  Get,
  Param,
} from '@nestjs/common';

import { CricketService } from './cricket.service.js';

@Controller('api/cricket')
export class CricketController {
  constructor(
    private readonly cricketService: CricketService,
  ) {}

  // List current live, upcoming and completed matches
  @Get('current')
  getCurrentMatches() {
    return this.cricketService.getCurrentMatches();
  }

  // Fetch details of one selected real match
  @Get('matches/:id')
  getMatchInfo(@Param('id') matchId: string) {
    return this.cricketService.getMatchInfo(matchId);
  }
}
