
import {
  Controller, Get, Post, Patch, Put, Delete,
  Body, Param, Req,
  HttpException, HttpStatus,
  UseGuards, ValidationPipe,
} from '@nestjs/common';
import { Request } from 'express';
import { Throttle } from '@nestjs/throttler';
import { CreateCatDto, UpdateCatDto, UpdateCatNameDto } from './dto/create-cat.dto';
import { CatsService } from './cats.service';
import { Cat } from './interfaces/cat.interface';
import { CatsImagesGenerator } from './cats-image-generator.service';
import { AuthGuard } from '../auth/auth.guard';
import { AdminGuard } from '../roles/admin.guard';
import { Public } from '../common/decorators/public.decorators';

@Controller('cats')
export class CatsController {
  constructor(private catsService: CatsService, private imageGeneratorService: CatsImagesGenerator) {}

  @Post()
  async create(@Body(new ValidationPipe()) createCatDto: CreateCatDto) {
    this.catsService.create(createCatDto);
  }

  @Get()
  @Public()
  async findAll(): Promise<Cat[]> {
    return this.catsService.findAll();
  }

  @Get('processed')
  async findAll_processed(): Promise<Cat[]> {
    return this.catsService.findAll_processed();
  }

  // -----------------------------------------------------------------------
  // Get cat IDs liked by the current user
  // -----------------------------------------------------------------------
  @Get('my-likes')
  @UseGuards(AuthGuard)
  async getMyLikes(
    @Req() req: Request & { user: { sub: string } },
  ): Promise<string[]> {
    return this.catsService.getLikedCatIds(req.user.sub);
  }

  // -----------------------------------------------------------------------
  // Renaissance portrait — main generation flow
  // Any authenticated user, 1/day limit for non-admins
  // -----------------------------------------------------------------------
  @Post('generate/renaissance')
  @UseGuards(AuthGuard)
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  async generateRenaissancePortrait(
    @Req() req: Request & { user: { sub: string; role: string } },
  ) {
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

    try {
      const { publicUrl, breed, age, painting } = await this.imageGeneratorService.generate_renaissance_portrait();
      const autoName = this.imageGeneratorService.renaissance_config.generateAutoName(painting.artist);
      const cat = await this.catsService.create_with_image({
        name: autoName,
        age,
        breed,
        image_path: publicUrl,
        user_id: userId,
        painting_title: painting.title,
        painting_artist: painting.artist,
      });
      return { catId: cat.id, imageUrl: publicUrl, breed, age };
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      throw new HttpException({ error: message }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // -----------------------------------------------------------------------
  // Name a generated cat (owner or admin only)
  // -----------------------------------------------------------------------
  @Patch(':id')
  @UseGuards(AuthGuard)
  async nameCat(
    @Param('id') id: string,
    @Body(new ValidationPipe()) dto: UpdateCatNameDto,
    @Req() req: Request & { user: { sub: string; role: string } },
  ) {
    const cat = await this.catsService.findOne(id);
    if (!cat) throw new HttpException('Cat not found', HttpStatus.NOT_FOUND);
    if (cat.user_id !== req.user.sub && req.user.role !== 'admin') {
      throw new HttpException('Forbidden', HttpStatus.FORBIDDEN);
    }
    const nameToUse = dto.name.trim() ||
      this.imageGeneratorService.renaissance_config.generateAutoName(cat.painting_artist);
    return this.catsService.updateName(id, nameToUse);
  }

  // -----------------------------------------------------------------------
  // Fruit cat generation — any authenticated user, fully random cat info
  // -----------------------------------------------------------------------
  @Post('generate/fruit')
  @UseGuards(AuthGuard)
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  async generateFruitCat(
    @Req() req: Request & { user: { sub: string; role: string } },
  ) {
    try {
      const breed = this.imageGeneratorService.renaissance_config.randomBreed();
      const age = this.imageGeneratorService.renaissance_config.randomAge();
      const { publicUrl } = await this.imageGeneratorService.generate_image();
      const name = this.imageGeneratorService.fruit_config.generateAutoName();
      const cat = await this.catsService.create_with_image({
        name,
        age,
        breed,
        image_path: publicUrl,
        user_id: req.user.sub,
      });
      return { catId: cat.id, imageUrl: publicUrl, name, breed, age };
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      throw new HttpException({ error: message }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // -----------------------------------------------------------------------
  // Toggle like on a cat (authenticated users)
  // -----------------------------------------------------------------------
  @Post(':id/like')
  @UseGuards(AuthGuard)
  async toggleLike(
    @Param('id') id: string,
    @Req() req: Request & { user: { sub: string } },
  ): Promise<{ liked: boolean; likes_count: number }> {
    const cat = await this.catsService.findOne(id);
    if (!cat) throw new HttpException('Cat not found', HttpStatus.NOT_FOUND);
    return this.catsService.toggleLike(id, req.user.sub);
  }

  // -----------------------------------------------------------------------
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
