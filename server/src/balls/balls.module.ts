import { Module } from '@nestjs/common';
import { BallsController } from './balls.controller.js';
import { BallsService } from './balls.service.js';
import { BallsGateway } from './balls.gateway.js';
import { PredictionsModule } from '../predictions/predictions.module.js';
import { AiModule } from '../ai/ai.module.js';

@Module({
  imports: [PredictionsModule, AiModule],
  controllers: [BallsController],
  providers: [BallsService, BallsGateway],
})
export class BallsModule {}