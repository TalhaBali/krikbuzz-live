
import {
  Body,
  Controller,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { ChatService } from './chat.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@Controller('api/matches/:id')
@UseGuards(JwtAuthGuard)
export class AskController {
  constructor(private readonly chatService: ChatService) {}

  // Ask about demo/database-backed match
  @Post('ask')
  askMatch(
    @Param('id') matchId: string,
    @Body('question') question: string,
    @Req() req: any,
  ) {
    return this.chatService.askMatch(
      req.user.userId,
      matchId,
      question,
    );
  }

  // Ask about external CricketData match
  @Post('ask/external')
  askExternalMatch(
    @Param('id') matchId: string,
    @Body('question') question: string,
    @Body('matchContext') matchContext: unknown,
    @Req() req: any,
  ) {
    return this.chatService.askExternalMatch(
      req.user.userId,
      matchId,
      question,
      matchContext,
    );
  }
}
