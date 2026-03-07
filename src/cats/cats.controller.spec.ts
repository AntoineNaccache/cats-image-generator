import { Test, TestingModule } from '@nestjs/testing';
import { CatsController } from './cats.controller';
import { CatsService } from './cats.service';
import { CatsImagesGenerator } from './cats-image-generator.service';
import { AuthGuard } from '../auth/auth.guard';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';

describe('CatsController', () => {
  let controller: CatsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CatsController],
      providers: [
        { provide: CatsService, useValue: { findAll: jest.fn(), findAll_processed: jest.fn(), create: jest.fn(), create_with_image: jest.fn().mockResolvedValue({ id: 'cat-uuid-1', age: 5, breed: 'Persian', image_path: 'http://test.url/renaissance.png', user_id: 'test-id' }), findOne: jest.fn().mockResolvedValue({ id: 'cat-uuid-1', user_id: 'test-id' }), updateName: jest.fn().mockResolvedValue({ id: 'cat-uuid-1', name: 'Whiskers' }), countTodayByUser: jest.fn().mockResolvedValue(0) } },
        { provide: CatsImagesGenerator, useValue: { generate_image: jest.fn().mockResolvedValue({ buffer: Buffer.from(''), publicUrl: 'http://test.url/img.png' }), generate_renaissance_portrait: jest.fn().mockResolvedValue({ buffer: Buffer.from(''), publicUrl: 'http://test.url/renaissance.png', breed: 'Persian', age: 5, painting: { title: 'Portrait of a Nobleman', artist: 'Raphael Sanzio', date: '1505', imageUrl: undefined } }), renaissance_config: { generateAutoName: jest.fn().mockReturnValue('Biscuit de Sanzio') }, filename: 'http://test.url/img.png' } },
        { provide: JwtService, useValue: { verifyAsync: jest.fn() } },
        { provide: Reflector, useValue: { getAllAndOverride: jest.fn() } },
        AuthGuard,
      ],
    }).compile();

    controller = module.get<CatsController>(CatsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
