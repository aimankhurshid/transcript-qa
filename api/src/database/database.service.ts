import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import pg from 'pg';

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly pool: pg.Pool;

  constructor(config: ConfigService) {
    this.pool = new pg.Pool({
      connectionString: config.getOrThrow<string>('DATABASE_URL'),
    });
    // without a listener, a dropped idle connection would crash the process
    this.pool.on('error', (error) => this.logger.error(error.message));
  }

  async query<T extends pg.QueryResultRow>(sql: string, params: unknown[] = []) {
    return (await this.pool.query<T>(sql, params)).rows;
  }

  /** All queries in `work` commit together or not at all. */
  async transaction<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    let broken: Error | undefined;
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch((e: Error) => (broken = e));
      throw error;
    } finally {
      client.release(broken); // a broken connection is closed, not reused
    }
  }

  async onApplicationShutdown() {
    await this.pool.end();
  }
}
