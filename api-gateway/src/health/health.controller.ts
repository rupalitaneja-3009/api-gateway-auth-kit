import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        gateway: 'up',
        auth: 'http://localhost:3001',
        users: 'http://localhost:3002',
      },
    };
  }
}
