
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { jwtpayload } from './interfaces/jwt-payload.interface';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt-ts';




@Injectable()
export class AuthService {
  constructor(private usersService: UsersService,
    private jwtService:JwtService,
  ) {}

  async signIn(username: string, pass: string): Promise<jwtpayload> {
    const user = await this.usersService.findOne(username);
    if (!user){
      throw new UnauthorizedException();
    }
    if (!(await bcrypt.compare(pass,user.password))) {
      throw new UnauthorizedException();
    }
       if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined');
}
const payload = { sub: user.userId, username: user.username };
    return {
      // 💡 Here the JWT secret key that's used for signing the payload 
      // is the key that was passsed in the JwtModule
      JsonWebToken: await this.jwtService.signAsync(payload),
    }
}
}
