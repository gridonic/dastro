import type {
  HandlerContext,
  HandlerEvent,
  HandlerResponse,
} from '@netlify/functions';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const client = {
  site: { find: vi.fn() },
  environments: {
    list: vi.fn(),
    find: vi.fn(),
    destroy: vi.fn(),
    fork: vi.fn(),
  },
};

vi.mock('@datocms/cma-client-node', () => ({
  buildClient: () => client,
}));

const { dailyBackupHandler } =
  await import('./daily-backup-handler.netlify.ts');

const env = (id: string, primary = false) => ({ id, meta: { primary } });

const run = async () =>
  (await dailyBackupHandler(
    {} as HandlerEvent,
    {} as HandlerContext,
  )) as HandlerResponse & { body: string };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-08T00:02:00Z'));
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  process.env.DATO_CMS_CMA_TOKEN = 'token';
  process.env.NETLIFY_BACKUP_KEEP_AT_LEAST_DAYS = '1';
  client.site.find.mockResolvedValue({ name: 'site' });
  client.environments.destroy.mockResolvedValue(undefined);
  client.environments.fork.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetAllMocks();
  delete process.env.DATO_CMS_CMA_TOKEN;
  delete process.env.NETLIFY_BACKUP_KEEP_AT_LEAST_DAYS;
});

describe('dailyBackupHandler', () => {
  it('creates today’s backup and deletes expired ones', async () => {
    process.env.NETLIFY_BACKUP_KEEP_AT_LEAST_DAYS = '2';
    client.environments.list.mockResolvedValue([
      env('main', true),
      env('backup-2026-12-06'),
      env('backup-2026-12-07'),
      env('feature-backup-test'),
    ]);

    const result = await run();

    expect(result.statusCode).toBe(200);
    expect(client.environments.destroy).toHaveBeenCalledOnce();
    expect(client.environments.destroy).toHaveBeenCalledWith(
      'backup-2026-12-06',
    );
    expect(client.environments.fork).toHaveBeenCalledWith(
      'main',
      { id: 'backup-2026-12-08' },
      { fast: true, force: true },
    );
  });

  it('keeps today’s backup and skips the fork when it already exists', async () => {
    client.environments.list.mockResolvedValue([
      env('main', true),
      env('backup-2026-12-08'),
    ]);

    const result = await run();

    expect(result.statusCode).toBe(200);
    expect(client.environments.destroy).not.toHaveBeenCalled();
    expect(client.environments.fork).not.toHaveBeenCalled();
  });

  it('succeeds when a concurrent run created the backup first', async () => {
    client.environments.list.mockResolvedValue([env('main', true)]);
    client.environments.fork.mockRejectedValue(new Error('422'));
    client.environments.find.mockResolvedValue(env('backup-2026-12-08'));

    const result = await run();

    expect(result.statusCode).toBe(200);
    expect(result.body).toContain('already exists');
  });

  it('fails when the fork fails and no backup exists', async () => {
    client.environments.list.mockResolvedValue([env('main', true)]);
    client.environments.fork.mockRejectedValue(new Error('boom'));
    client.environments.find.mockRejectedValue(new Error('404'));

    const result = await run();

    expect(result.statusCode).toBe(500);
  });

  it('still creates the backup when a deletion fails', async () => {
    client.environments.list.mockResolvedValue([
      env('main', true),
      env('backup-2026-12-01'),
    ]);
    client.environments.destroy.mockRejectedValue(new Error('404'));

    const result = await run();

    expect(result.statusCode).toBe(200);
    expect(client.environments.fork).toHaveBeenCalledOnce();
  });

  it('skips when retention is 0', async () => {
    process.env.NETLIFY_BACKUP_KEEP_AT_LEAST_DAYS = '0';

    const result = await run();

    expect(result.statusCode).toBe(200);
    expect(client.environments.list).not.toHaveBeenCalled();
  });
});
