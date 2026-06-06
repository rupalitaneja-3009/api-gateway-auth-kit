import {
  Controller,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Headers,
} from '@nestjs/common';
import { ProxyService } from './proxy.service';
import { ConfigService } from '@nestjs/config';

@Controller('users')
export class UserProxyController {
  constructor(
    private proxyService: ProxyService,
    private configService: ConfigService,
  ) {}

  @Get('profile')
  getProfile(@Headers() headers: any) {
    return this.proxyService.forward(
      this.configService.get('USER_SERVICE_URL') as string,
      '/users/profile',
      'GET',
      null,
      headers,
    );
  }

  @Put('profile')
  updateProfile(@Body() body: any, @Headers() headers: any) {
    return this.proxyService.forward(
      this.configService.get('USER_SERVICE_URL') as string,
      '/users/profile',
      'PUT',
      body,
      headers,
    );
  }

  @Delete('account')
  deleteAccount(@Headers() headers: any) {
    return this.proxyService.forward(
      this.configService.get('USER_SERVICE_URL') as string,
      '/users/account',
      'DELETE',
      null,
      headers,
    );
  }

  @Get()
  findAll(@Headers() headers: any) {
    return this.proxyService.forward(
      this.configService.get('USER_SERVICE_URL') as string,
      '/users',
      'GET',
      null,
      headers,
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Headers() headers: any) {
    return this.proxyService.forward(
      this.configService.get('USER_SERVICE_URL') as string,
      `/users/${id}`,
      'GET',
      null,
      headers,
    );
  }
}
