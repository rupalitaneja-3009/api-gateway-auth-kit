import { Controller, Post, Get, Body, Req, Headers } from '@nestjs/common';
import { ProxyService } from './proxy.service';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Controller('auth')
export class AuthProxyController {
  constructor(
    private proxyService: ProxyService,
    private configService: ConfigService,
  ) {}

  @Post('register')
  register(@Body() body: any) {
    return this.proxyService.forward(
      this.configService.get('AUTH_SERVICE_URL') as string,
      '/auth/register',
      'POST',
      body,
    );
  }

  @Post('login')
  login(@Body() body: any) {
    return this.proxyService.forward(
      this.configService.get('AUTH_SERVICE_URL') as string,
      '/auth/login',
      'POST',
      body,
    );
  }

  @Post('logout')
  logout(@Body() body: any, @Headers() headers: any) {
    return this.proxyService.forward(
      this.configService.get('AUTH_SERVICE_URL') as string,
      '/auth/logout',
      'POST',
      body,
      headers,
    );
  }

  @Post('refresh')
  refresh(@Body() body: any) {
    return this.proxyService.forward(
      this.configService.get('AUTH_SERVICE_URL') as string,
      '/auth/refresh',
      'POST',
      body,
    );
  }

  @Get('me')
  getMe(@Headers() headers: any) {
    return this.proxyService.forward(
      this.configService.get('AUTH_SERVICE_URL') as string,
      '/auth/me',
      'GET',
      null,
      headers,
    );
  }
}
