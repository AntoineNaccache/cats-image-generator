import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: AppService,
          useValue: { getHealth: jest.fn().mockResolvedValue({ status: 'ok' }) },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  it('should return health status', async () => {
    const result = await appController.root();
    expect(result).toHaveProperty('status', 'ok');
  });
});
