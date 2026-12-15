import { Controller, Get } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AppService, HealthCheckResult } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Get('health')
  getHealth(): Promise<HealthCheckResult> {
    return this.appService.checkHealth();
  }
}
