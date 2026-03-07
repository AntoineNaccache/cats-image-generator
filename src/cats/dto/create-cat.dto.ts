
import { IsString, IsInt, IsNotEmpty } from 'class-validator';

export class CreateCatDto {
  @IsString()
  name: string;

  @IsInt()
  age: number;

  @IsString()
  breed: string;
  

}


export class CreateCatWithImageDto extends CreateCatDto {

  @IsString()
  image_path: string;

  @IsString()
  user_id: string;

}


//export class CreateCatDto {
//  name: string;
//  age: number;
//  breed: string;
//}
export class ListAllEntities {
  limit:number
}

export class UpdateCatDto{

}

export class UpdateCatNameDto {
  @IsString()
  name: string;
}

