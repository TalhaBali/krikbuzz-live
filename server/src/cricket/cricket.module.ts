import { Module } from '@nestjs/common';
import { CricketController } from './cricket.controller.js';
import { CricketService } from './cricket.service.js';

@Module({
  controllers: [CricketController],
  providers: [CricketService],
})
export class CricketModule {}