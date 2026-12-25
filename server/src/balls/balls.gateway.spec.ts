import { Test, TestingModule } from '@nestjs/testing';
import { BallsGateway } from './balls.gateway.js';

describe('BallsGateway', () => {
  let gateway: BallsGateway;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BallsGateway],
    }).compile();

    gateway = module.get<BallsGateway>(BallsGateway);
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });
});
