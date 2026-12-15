import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const securityLogger = new Logger('SecurityLogger');

function sanitizeLogValue(value: string, maxLength = 120): string {
  return value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/"/g, "'")
    .trim()
    .slice(0, maxLength);
}

function getSafePath(req: Request): string {
  const raw = req.originalUrl || req.url || '/';
  const pathOnly = raw.split('?')[0] || '/';
  return sanitizeLogValue(pathOnly, 200);
}

function getClientIp(req: Request): string {
  return sanitizeLogValue(req.ip || req.socket?.remoteAddress || 'unknown', 64);
}

export function createSecurityLoggerMiddleware(
  logger: Logger = securityLogger,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const startTime = Date.now();

    res.on('finish', () => {
      const status = res.statusCode;
      const method = sanitizeLogValue(req.method || 'UNKNOWN', 16);
      const path = getSafePath(req);

      // Skip noisy CORS preflight and healthy UptimeRobot /health pings
      if (method === 'OPTIONS') return;
      if (
        path === '/health' &&
        (method === 'GET' || method === 'HEAD') &&
        status < 400
      ) {
        return;
      }

      const ip = getClientIp(req);
      const durationMs = Date.now() - startTime;
      const rawUa = req.headers['user-agent'];
      const ua = sanitizeLogValue(
        typeof rawUa === 'string' ? rawUa : 'unknown',
        120,
      );

      if (status === 429) {
        logger.warn(
          `[SECURITY][429 RATE_LIMIT] ip=${ip} method=${method} path=${path} status=${status} ms=${durationMs} ua="${ua}"`,
        );
        return;
      }

      if (status === 401 || status === 403) {
        const label = status === 401 ? 'AUTH_FAIL' : 'FORBIDDEN';
        logger.warn(
          `[SECURITY][${status} ${label}] ip=${ip} method=${method} path=${path} status=${status} ms=${durationMs} ua="${ua}"`,
        );
        return;
      }

      if (status >= 500) {
        logger.error(
          `[SERVER_ERROR][${status}] ip=${ip} method=${method} path=${path} status=${status} ms=${durationMs} ua="${ua}"`,
        );
        return;
      }

      logger.log(
        `[ACCESS] ip=${ip} method=${method} path=${path} status=${status} ms=${durationMs}`,
      );
    });

    next();
  };
}
