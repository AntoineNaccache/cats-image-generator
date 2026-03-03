
import { Module } from '@nestjs/common';
import { CatsController } from './cats.controller';
import { CatsService } from './cats.service';
import { CatsImagesGenerator } from './cats-image-generator.service';
import { SupabaseModule } from '../supabase/supabase.module';

@Module({
  imports: [SupabaseModule],
  controllers: [CatsController],
  providers: [CatsService, CatsImagesGenerator],
  exports: [CatsService, CatsImagesGenerator],
})
export class CatsModule {}
