import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

export interface HealthCheckResult {
  status: 'ok';
  database: 'connected';
  cached: boolean;
  timestamp: string;
}

const HEALTH_CACHE_TTL_MS = 60_000;
const HEALTH_DB_TIMEOUT_MS = 5_000;

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);
  private lastHealthyAt = 0;

  constructor(private readonly prisma: PrismaService) {}

  getHello(): string {
    return 'Hello World!';
  }

  async checkHealth(): Promise<HealthCheckResult> {
    const now = Date.now();
    if (
      this.lastHealthyAt > 0 &&
      now - this.lastHealthyAt < HEALTH_CACHE_TTL_MS
    ) {
      return {
        status: 'ok',
        database: 'connected',
        cached: true,
        timestamp: new Date(now).toISOString(),
      };
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Database health check timed out')),
          HEALTH_DB_TIMEOUT_MS,
        );
      });

      await Promise.race([this.prisma.$queryRaw`SELECT 1`, timeoutPromise]);

      this.lastHealthyAt = Date.now();
      return {
        status: 'ok',
        database: 'connected',
        cached: false,
        timestamp: new Date(this.lastHealthyAt).toISOString(),
      };
    } catch (error) {
      this.lastHealthyAt = 0;
      const message =
        error instanceof Error ? error.message : 'Unknown database error';
      this.logger.warn(`Health check failed: ${message}`);
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
