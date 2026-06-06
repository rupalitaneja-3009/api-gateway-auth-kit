import { Injectable, HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosRequestConfig } from 'axios';

@Injectable()
export class ProxyService {
  constructor(private configService: ConfigService) {}

  async forward(
    serviceUrl: string,
    path: string,
    method: string,
    body?: any,
    headers?: any,
  ) {
    const url = `${serviceUrl}${path}`;
    const config: AxiosRequestConfig = {
      method,
      url,
      headers: {
        'Content-Type': 'application/json',
        ...(headers?.authorization && {
          authorization: headers.authorization,
        }),
      },
      ...(body && { data: body }),
    };

    try {
      const response = await axios(config);
      return response.data;
    } catch (error: any) {
      throw new HttpException(
        error.response?.data || 'Service unavailable',
        error.response?.status || 503,
      );
    }
  }
}
