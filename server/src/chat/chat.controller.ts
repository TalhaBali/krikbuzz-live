
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { ChatService } from './chat.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@Controller('api/matches/:id/chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  // Send message to demo or database-backed match
  @Post()
  sendMessage(
    @Param('id') matchId: string,
    @Body('text') text: string,
    @Req() req: any,
  ) {
    return this.chatService.sendMessage(
      req.user.userId,
      matchId,
      text,
    );
  }

  // Get messages for demo or database-backed match
  @Get()
  getMessages(@Param('id') matchId: string) {
    return this.chatService.getMessages(matchId);
  }

  // Send message to external CricketData match
  @Post('external')
  sendExternalMessage(
    @Param('id') externalMatchId: string,
    @Body('text') text: string,
    @Req() req: any,
  ) {
    return this.chatService.sendExternalMessage(
      req.user.userId,
      externalMatchId,
      text,
    );
  }

  // Get messages for external CricketData match
  @Get('external')
  getExternalMessages(
    @Param('id') externalMatchId: string,
  ) {
    return this.chatService.getExternalMessages(
      externalMatchId,
    );
  }
}
