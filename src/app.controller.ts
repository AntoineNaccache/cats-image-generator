import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from './common/decorators/public.decorators';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Public()
  root() {
    return this.appService.getHealth();
  }

  @Get('health')
  @Public()
  health() {
    return this.appService.getHealth();
  }
}
