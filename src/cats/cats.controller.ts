
import { Controller, Get, Query, Post, Body, Put, Param, Delete, HttpException, HttpStatus, Header, StreamableFile, UsePipes, UseGuards, Req } from '@nestjs/common';
import { Request } from 'express';
import { Throttle } from '@nestjs/throttler';
import  { UpdateCatDto, ListAllEntities,CreateCatWithImageDto} from './dto/create-cat.dto';
import type { CreateCatDto } from './dto/create-cat.dto';
import { CatsService } from './cats.service';
import { Cat,Cat_with_image } from './interfaces/cat.interface';
import { CatsImagesGenerator } from './cats-image-generator.service';
import { ValidationPipe } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AdminGuard } from '../roles/admin.guard';
import { Public } from '../common/decorators/public.decorators';


@Controller('cats')
export class CatsController {
  constructor(private catsService:CatsService,private imageGeneratorService:CatsImagesGenerator){}
  @Post()
  
async create(
  @Body(new ValidationPipe()) createCatDto: CreateCatDto,
) {
  this.catsService.create(createCatDto);
}
  @Get()
  @Public()
  async findAll(): Promise<Cat[]> {
    return this.catsService.findAll();
  }
  @Get("processed")
  async findAll_processed(): Promise<Cat[]> {
    return this.catsService.findAll_processed();
  }

@Post('generate')
@UseGuards(AuthGuard)
@Throttle({ short: { limit: 5, ttl: 60000 } })
@Header('Content-Type', 'image/png')
async generateCatImage(
  @Body() createCatDto: CreateCatDto,
  @Req() req: Request & { user: { sub: string; role: string } },
): Promise<StreamableFile>
{
    const { sub: userId, role } = req.user;

    if (role !== 'admin') {
      const countToday = await this.catsService.countTodayByUser(userId);
      if (countToday >= 1) {
        throw new HttpException(
          'Daily limit reached. You can generate one image per day.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    const buffer = await this.imageGeneratorService.generate_image(createCatDto);
    const catWithImage = Object.assign(new CreateCatWithImageDto(), {
      ...createCatDto,
      image_path: this.imageGeneratorService.filename,
      user_id: userId,
    });
    this.catsService.create_with_image(catWithImage);
    return new StreamableFile(buffer);
}



  @Get(':id')
  
  findOne(@Param('id') id: string) {
    return `This action returns a #${id} cat`;
  }

  @Put(':id')
  @UseGuards(AuthGuard, AdminGuard)
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  update(@Param('id') id: string, @Body() updateCatDto: UpdateCatDto) {
    return `This action updates a #${id} cat`;
  }

  @Delete(':id')
  @UseGuards(AuthGuard, AdminGuard)
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  remove(@Param('id') id: string) {
    return `This action removes a #${id} cat`;
  }
}
