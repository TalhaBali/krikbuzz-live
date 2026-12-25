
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

  @Get()
  getMessages(@Param('id') matchId: string) {
    return this.chatService.getMessages(matchId);
  }
}
