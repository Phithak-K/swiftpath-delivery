import { ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';

describe('AppController', () => {
  let appController: AppController;
  let prismaMock: { $queryRaw: jest.Mock };

  beforeEach(async () => {
    prismaMock = {
      $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    };

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService, { provide: PrismaService, useValue: prismaMock }],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });

  describe('health', () => {
    it('should run SELECT 1 and return healthy status on first call', async () => {
      const result = await appController.getHealth();

      expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
      expect(result.status).toBe('ok');
      expect(result.database).toBe('connected');
      expect(result.cached).toBe(false);
      expect(result.timestamp).toBeDefined();
    });

    it('should return cached status within TTL without re-querying DB', async () => {
      await appController.getHealth();
      const second = await appController.getHealth();

      expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
      expect(second.status).toBe('ok');
      expect(second.database).toBe('connected');
      expect(second.cached).toBe(true);
    });

    it('should throw ServiceUnavailableException (503) when DB fails', async () => {
      prismaMock.$queryRaw.mockRejectedValueOnce(
        new Error('Connection refused'),
      );

      await expect(appController.getHealth()).rejects.toThrow(
        ServiceUnavailableException,
      );
    });
  });
});
