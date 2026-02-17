
import { Injectable } from '@nestjs/common';
import { Cat } from './interfaces/cat.interface';
import { Cat_with_image } from './interfaces/cat.interface';

@Injectable()
export class CatsService {
  private readonly cats: Cat[] = [];
  private readonly cats_with_image: Cat_with_image[]=[];

  create(cat: Cat) {
    this.cats.push(cat);
  }
  create_with_image(cat_with_image:Cat_with_image){
    this.cats_with_image.push(cat_with_image)

  }

  findAll(): Cat[] {
    return this.cats;
  }
  findAll_processed(): Cat[] {
    return this.cats_with_image;
  }
}
