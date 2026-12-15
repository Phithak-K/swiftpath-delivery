import { EventEmitter } from 'events';
import { Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { createSecurityLoggerMiddleware } from './security-logger.middleware';

describe('createSecurityLoggerMiddleware', () => {
  let mockLogger: {
    log: jest.Mock<void, [string]>;
    warn: jest.Mock<void, [string]>;
    error: jest.Mock<void, [string]>;
  };

  beforeEach(() => {
    mockLogger = {
      log: jest.fn<void, [string]>(),
      warn: jest.fn<void, [string]>(),
      error: jest.fn<void, [string]>(),
    };
  });

  function runMiddleware(
    reqOverrides: Partial<Request>,
    statusCode: number,
  ): void {
    const middleware = createSecurityLoggerMiddleware(
      mockLogger as unknown as Logger,
    );
    const resEmitter = new EventEmitter();
    const res = Object.assign(resEmitter, {
      statusCode,
    }) as unknown as Response;
    const req = {
      method: 'GET',
      originalUrl: '/orders/track/SP-DEMO-001',
      ip: '203.0.113.10',
      headers: { 'user-agent': 'Mozilla/5.0' },
      ...reqOverrides,
    } as unknown as Request;
    const next = jest.fn();

    middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    resEmitter.emit('finish');
  }

  it('[TC-SL01] ควรบันทึก WARN [SECURITY][429 RATE_LIMIT] พร้อม IP จริงเมื่อโดนจำกัดอัตราคำขอ', () => {
    runMiddleware(
      {
        method: 'POST',
        originalUrl: '/auth/forgot-password',
        ip: '198.51.100.42',
        headers: { 'user-agent': 'python-requests/2.31' },
      },
      429,
    );

    expect(mockLogger.warn).toHaveBeenCalledTimes(1);
    const [msg] = mockLogger.warn.mock.calls[0];
    expect(msg).toContain('[SECURITY][429 RATE_LIMIT]');
    expect(msg).toContain('ip=198.51.100.42');
    expect(msg).toContain('method=POST');
    expect(msg).toContain('path=/auth/forgot-password');
    expect(msg).toContain('ua="python-requests/2.31"');
  });

  it('[TC-SL02] ควรบันทึก WARN [SECURITY][401/403] และตัด Query String ออกจาก Path', () => {
    runMiddleware(
      {
        method: 'POST',
        originalUrl: '/auth/login?token=secret123',
        ip: '198.51.100.7',
      },
      401,
    );
    runMiddleware(
      {
        method: 'GET',
        originalUrl: '/users/admin?email=admin@test.com',
        ip: '198.51.100.8',
      },
      403,
    );

    expect(mockLogger.warn).toHaveBeenCalledTimes(2);
    const [msg401] = mockLogger.warn.mock.calls[0];
    const [msg403] = mockLogger.warn.mock.calls[1];
    expect(msg401).toContain('[SECURITY][401 AUTH_FAIL]');
    expect(msg401).toContain('path=/auth/login');
    expect(msg401).not.toContain('secret123');
    expect(msg403).toContain('[SECURITY][403 FORBIDDEN]');
    expect(msg403).toContain('path=/users/admin');
    expect(msg403).not.toContain('admin@test.com');
  });

  it('[TC-SL03] ควรบันทึก ERROR [SERVER_ERROR] เมื่อเกิด 5xx รวมถึง /health ที่ล่ม 503', () => {
    runMiddleware(
      { method: 'GET', originalUrl: '/health', ip: '198.51.100.99' },
      503,
    );

    expect(mockLogger.error).toHaveBeenCalledTimes(1);
    const [msg] = mockLogger.error.mock.calls[0];
    expect(msg).toContain('[SERVER_ERROR][503]');
    expect(msg).toContain('path=/health');
  });

  it('[TC-SL04] ควรข้าม Log ของ GET/HEAD /health ที่ได้ 200 OK และ OPTIONS preflight', () => {
    runMiddleware({ method: 'GET', originalUrl: '/health' }, 200);
    runMiddleware({ method: 'HEAD', originalUrl: '/health' }, 200);
    runMiddleware({ method: 'OPTIONS', originalUrl: '/auth/login' }, 204);

    expect(mockLogger.log).not.toHaveBeenCalled();
    expect(mockLogger.warn).not.toHaveBeenCalled();
    expect(mockLogger.error).not.toHaveBeenCalled();
  });

  it('[TC-SL05] ควรบันทึก [ACCESS] สำหรับคำขอปกติโดยไม่หลุด Body/Authorization', () => {
    runMiddleware(
      {
        method: 'POST',
        originalUrl: '/orders',
        ip: '203.0.113.20',
        headers: {
          authorization: 'Bearer SUPER_SECRET_JWT',
          'user-agent': 'Chrome/120',
        },
        body: { password: 'my-secret-password' },
      },
      201,
    );

    expect(mockLogger.log).toHaveBeenCalledTimes(1);
    const [msg] = mockLogger.log.mock.calls[0];
    expect(msg).toContain('[ACCESS]');
    expect(msg).toContain('ip=203.0.113.20');
    expect(msg).toContain('status=201');
    expect(msg).not.toContain('SUPER_SECRET_JWT');
    expect(msg).not.toContain('my-secret-password');
  });

  it('[TC-SL06] ควรล้างอักขระขึ้นบรรทัดใหม่ใน User-Agent เพื่อป้องกัน Log Injection', () => {
    runMiddleware(
      {
        method: 'POST',
        originalUrl: '/auth/login',
        headers: { 'user-agent': 'BadBot\r\n[SECURITY][FAKE] "injected"' },
      },
      429,
    );

    const [msg] = mockLogger.warn.mock.calls[0];
    expect(msg).not.toContain('\n');
    expect(msg).not.toContain('\r');
    expect(msg).toContain('ua="BadBot [SECURITY][FAKE] \'injected\'"');
  });
});
