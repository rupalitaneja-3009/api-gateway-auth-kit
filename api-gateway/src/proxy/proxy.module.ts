import { Module, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthProxyController } from './auth-proxy.controller';
import { UserProxyController } from './user-proxy.controller';
import { ProxyService } from './proxy.service';
import { LoggerMiddleware } from '../middleware/logger.middleware';
import { AuthMiddleware } from '../middleware/auth.middleware';

@Module({
  imports: [ConfigModule],
  controllers: [AuthProxyController, UserProxyController],
  providers: [ProxyService],
})
export class ProxyModule {
  configure(consumer: MiddlewareConsumer) {
    // Logger on all routes
    consumer.apply(LoggerMiddleware).forRoutes('*');

    // Auth middleware only on protected routes
    consumer
      .apply(AuthMiddleware)
      .exclude(
        { path: 'auth/register', method: RequestMethod.POST },
        { path: 'auth/login', method: RequestMethod.POST },
        { path: 'auth/refresh', method: RequestMethod.POST },
        { path: 'auth/google', method: RequestMethod.GET },
        { path: 'auth/google/callback', method: RequestMethod.GET },
        { path: 'health', method: RequestMethod.GET },
      )
      .forRoutes('*');
  }
}
