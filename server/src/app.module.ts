import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { MatchesModule } from './matches/matches.module.js';
import { BallsModule } from './balls/balls.module.js';
import { PredictionsModule } from './predictions/predictions.module.js';
import { ChatModule } from './chat/chat.module.js';
import { AiModule } from './ai/ai.module.js';
import { CricketModule } from './cricket/cricket.module.js';


@Module({
  imports: [PrismaModule, AuthModule, MatchesModule, BallsModule, PredictionsModule, ChatModule, AiModule, CricketModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
