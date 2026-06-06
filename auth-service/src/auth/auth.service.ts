import {
    Injectable,
    UnauthorizedException,
    BadRequestException,
  } from '@nestjs/common';
  import { JwtService } from '@nestjs/jwt';
  import { ConfigService } from '@nestjs/config';
  import { UsersService } from '../users/users.service';
  import { RegisterDto } from './dto/register.dto';
  import { LoginDto } from './dto/login.dto';
  import * as bcrypt from 'bcrypt';
  import { createClient } from 'redis';
  
  @Injectable()
  export class AuthService {
    private redisClient: any;
  
    constructor(
      private usersService: UsersService,
      private jwtService: JwtService,
      private configService: ConfigService,
    ) {
      this.redisClient = createClient({
        socket: {
          host: this.configService.get('REDIS_HOST'),
          port: this.configService.get<number>('REDIS_PORT'),
        },
      });
      this.redisClient.connect();
    }
  
    async register(registerDto: RegisterDto) {
      const user = await this.usersService.create(
        registerDto.name,
        registerDto.email,
        registerDto.password,
      );
      const tokens = await this.generateTokens(user.id, user.email, user.role);
      return {
        message: 'User registered successfully',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        ...tokens,
      };
    }
  
    async login(loginDto: LoginDto) {
      const user = await this.usersService.findByEmail(loginDto.email);
      if (!user) throw new UnauthorizedException('Invalid credentials');
  
      const isPasswordValid = await bcrypt.compare(
        loginDto.password,
        user.password,
      );
      if (!isPasswordValid)
        throw new UnauthorizedException('Invalid credentials');
  
      const tokens = await this.generateTokens(user.id, user.email, user.role);
      return {
        message: 'Login successful',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        ...tokens,
      };
    }
  
    async logout(token: string) {
      const decoded = this.jwtService.decode(token) as any;
      if (decoded && decoded.exp) {
        const ttl = decoded.exp - Math.floor(Date.now() / 1000);
        if (ttl > 0) {
          await this.redisClient.setEx(`blacklist:${token}`, ttl, '1');
        }
      }
      await this.usersService.revokeRefreshToken(token);
      return { message: 'Logged out successfully' };
    }
  
    async refreshToken(token: string) {
      const refreshToken = await this.usersService.findRefreshToken(token);
      if (!refreshToken) throw new UnauthorizedException('Invalid refresh token');
  
      if (new Date() > refreshToken.expiresAt) {
        throw new UnauthorizedException('Refresh token expired');
      }
  
      const user = await this.usersService.findById(refreshToken.userId);
      if (!user) throw new UnauthorizedException('User not found');
  
      await this.usersService.revokeRefreshToken(token);
      const tokens = await this.generateTokens(user.id, user.email, user.role);
      return {
        message: 'Token refreshed successfully',
        ...tokens,
      };
    }
  
    async googleLogin(user: any) {
      const tokens = await this.generateTokens(user.id, user.email, user.role);
      return {
        message: 'Google login successful',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        ...tokens,
      };
    }
  
    async isTokenBlacklisted(token: string): Promise<boolean> {
      const result = await this.redisClient.get(`blacklist:${token}`);
      return result === '1';
    }
  
    private async generateTokens(userId: string, email: string, role: string) {
      const payload = { sub: userId, email, role };
  
      const accessToken = this.jwtService.sign(payload, {
        secret: this.configService.get('JWT_SECRET'),
        expiresIn: this.configService.get('JWT_EXPIRES_IN'),
      });
  
      const refreshToken = this.jwtService.sign(payload, {
        secret: this.configService.get('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_IN'),
      });
  
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      await this.usersService.saveRefreshToken(userId, refreshToken, expiresAt);
  
      return { accessToken, refreshToken };
    }
  }