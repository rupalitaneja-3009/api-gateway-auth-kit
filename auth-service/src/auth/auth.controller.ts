import {
    Controller,
    Post,
    Body,
    Get,
    UseGuards,
    Request,
    Headers,
  } from '@nestjs/common';
  import { AuthService } from './auth.service';
  import { RegisterDto } from './dto/register.dto';
  import { LoginDto } from './dto/login.dto';
  import { JwtAuthGuard } from './guards/jwt-auth.guard';
  import { AuthGuard } from '@nestjs/passport';
  
  @Controller('auth')
  export class AuthController {
    constructor(private readonly authService: AuthService) {}
  
    @Post('register')
    register(@Body() registerDto: RegisterDto) {
      return this.authService.register(registerDto);
    }
  
    @Post('login')
    login(@Body() loginDto: LoginDto) {
      return this.authService.login(loginDto);
    }
  
    @Post('logout')
    @UseGuards(JwtAuthGuard)
    logout(@Headers('authorization') auth: string) {
      const token = auth?.replace('Bearer ', '');
      return this.authService.logout(token);
    }
  
    @Post('refresh')
    refresh(@Body('refreshToken') refreshToken: string) {
      return this.authService.refreshToken(refreshToken);
    }
  
    @Get('google')
    @UseGuards(AuthGuard('google'))
    googleAuth() {}
  
    @Get('google/callback')
    @UseGuards(AuthGuard('google'))
    googleAuthCallback(@Request() req) {
      return this.authService.googleLogin(req.user);
    }
  
    @Get('me')
    @UseGuards(JwtAuthGuard)
    getMe(@Request() req) {
      return {
        user: {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
        },
      };
    }
  }