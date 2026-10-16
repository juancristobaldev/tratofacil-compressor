import { HealthController } from '../src/health/health.controller';

describe('HealthController (tratofacil-compressor Resiliencia Redis & Bull)', () => {
  let controller: HealthController;
  let mockQueue: any;
  let mockPrisma: any;

  beforeEach(() => {
    mockQueue = {
      client: {
        ping: jest.fn(),
      },
      getWaitingCount: jest.fn(),
      getActiveCount: jest.fn(),
      getFailedCount: jest.fn(),
      getDelayedCount: jest.fn(),
    };

    mockPrisma = {
      image: {
        groupBy: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
    };

    controller = new HealthController(mockQueue, mockPrisma);
  });

  describe('check() — Estado de Salud y Fallback de Resiliencia', () => {
    it('debe responder status ok y redis connected cuando Redis responde PONG', async () => {
      mockQueue.client.ping.mockResolvedValue('PONG');
      mockQueue.getWaitingCount.mockResolvedValue(5);
      mockQueue.getActiveCount.mockResolvedValue(1);
      mockQueue.getFailedCount.mockResolvedValue(0);
      mockQueue.getDelayedCount.mockResolvedValue(2);

      const res = await controller.check();

      expect(res.status).toBe('ok');
      expect(res.redis).toBe('connected');
      expect(res.bull).toEqual({
        queue: 'media',
        waiting: 5,
        active: 1,
        delayed: 2,
        failed: 0,
      });
    });

    it('debe responder status degraded y redis disconnected cuando Redis cae o rechaza conexión (sin lanzar excepción 500)', async () => {
      mockQueue.client.ping.mockRejectedValue(new Error('Connection refused: 127.0.0.1:6379'));

      const res = await controller.check();

      expect(res.status).toBe('degraded');
      expect(res.redis).toBe('disconnected');
      expect(res.bull).toEqual({
        queue: 'media',
        waiting: 0,
        active: 0,
        delayed: 0,
        failed: 0,
      });
    });
  });
});
