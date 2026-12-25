import { Controller, Get, Param } from '@nestjs/common';
import { MatchesService } from './matches.service.js';

@Controller('api/matches')
export class MatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Get()
  getAllMatches() {
    return this.matchesService.getAllMatches();
  }

  @Get(':id/scoreboard')
    getScoreboard(@Param('id') matchId: string) {
    return this.matchesService.getScoreboard(matchId);
  }
}
