import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Request,
  UseGuards
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import type { signInDto } from './dto/sign-in-dto';
import { Public } from 'src/common/decorators/public.decorators';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @HttpCode(HttpStatus.OK)
  @Post('login')
  @Public()
  @Throttle({ short: { limit: 3, ttl: 60000 } })
  signIn(@Body() signInDto: signInDto) {
    return this.authService.signIn(signInDto.username, signInDto.password);
  }

  @HttpCode(HttpStatus.CREATED)
  @Post('signup')
  @Public()
  @Throttle({ short: { limit: 3, ttl: 60000 } })
  async signUp(
    @Body()
    body: {
      username: string;
      email: string;
      password: string;
      firstName?: string;
      lastName?: string;
    },
  ) {
    return this.authService.signUp(
      body.username,
      body.email,
      body.password,
      body.firstName,
      body.lastName,
    );
  }
  
  @Get('profile')
  getProfile(@Request() req) {
    return req.user;
  }
}
