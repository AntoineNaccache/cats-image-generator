
import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt-ts';
import { User } from './interfaces/users.interface';
import { config } from 'dotenv';

config();

if (!process.env.MOCKPASSWORD) {throw new Error("d")}


@Injectable()
export class UsersService {
  private readonly users = [
    {
      userId: 1,
      username: 'john',
      password: bcrypt.hashSync(process.env.MOCKPASSWORD!, 10),
    },
    {
      userId: 2,
      username: 'maria',
      password: bcrypt.hashSync(process.env.MOCKPASSWORD!, 10),
    },
  ];

  async findOne(username: string): Promise<User | undefined> {
    return this.users.find(user => user.username === username);
  }
  async createUser(username: string, plainPassword: string) {
  const hash = await bcrypt.hash(plainPassword, 10);
  const newUser = {
    userId: this.users.length + 1,
    username,
    password: hash,
  };
  this.users.push(newUser);
  return { userId: newUser.userId, username: newUser.username };
}

}
