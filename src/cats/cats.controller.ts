
import { Controller, Get, Query, Post, Body, Put, Param, Delete,HttpException,HttpStatus,Header,StreamableFile,UsePipes, UseGuards } from '@nestjs/common';
import  { UpdateCatDto, ListAllEntities,CreateCatWithImageDto} from './dto/create-cat.dto';
import type { CreateCatDto } from './dto/create-cat.dto';
import { CatsService } from './cats.service';
import { Cat,Cat_with_image } from './interfaces/cat.interface';
import { CatsImagesGenerator } from './cats-image-generator.service';
import { ValidationPipe } from '@nestjs/common';
import { AuthGuard } from 'src/auth/auth.guard';
import { AdminGuard } from 'src/roles/admin.guard';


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
  
  async findAll(): Promise<Cat[]> {
    return this.catsService.findAll();
  }
  @Get("processed")
  
  async findAll_processed(): Promise<Cat[]> {
    return this.catsService.findAll();
  }

@Post('generate')
@UseGuards(AuthGuard, AdminGuard)
@Header('Content-Type', 'image/png')
async generateCatImage(
  @Body() createCatDto:CreateCatDto,
): Promise<StreamableFile> 
{
    const buffer = await this.imageGeneratorService.generate_image();
    const catWithImage = Object.assign(new CreateCatWithImageDto(), {
    ...createCatDto,
    image_path: this.imageGeneratorService.filename,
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
  update(@Param('id') id: string, @Body() updateCatDto: UpdateCatDto) {
    return `This action updates a #${id} cat`;
  }

  @Delete(':id')
  @UseGuards(AuthGuard, AdminGuard)
  remove(@Param('id') id: string) {
    return `This action removes a #${id} cat`;
  }
}
