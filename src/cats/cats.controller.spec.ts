import { Test, TestingModule } from '@nestjs/testing';
import { CatsController } from './cats.controller';
import { CatsService } from './cats.service';
import { CatsImagesGenerator } from './cats-image-generator.service';

describe('CatsController', () => {
  let controller: CatsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CatsController],
      providers: [
        { provide: CatsService, useValue: { findAll: jest.fn(), findAll_processed: jest.fn(), create: jest.fn(), create_with_image: jest.fn() } },
        { provide: CatsImagesGenerator, useValue: { generate_image: jest.fn(), filename: '' } },
      ],
    }).compile();

    controller = module.get<CatsController>(CatsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
