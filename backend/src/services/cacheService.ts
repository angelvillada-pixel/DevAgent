// =============================================================================
// SERVICIO DE CACHÉ CON REDIS
// =============================================================================

import Redis from 'ioredis';
import { redisConfig } from '../config/env.js';

interface CacheData {
  response: string;
  modelUsed: string;
  queryType: string;
  request_id?: string;
  reasoning?: { analysis: string; model_used: string; tokens_used: number };
}

export class CacheService {
  private client: Redis | null = null;
  private ttl: number;
  private redisAvailable: boolean = false;

  constructor(ttl: number = 3600) {
    this.ttl = ttl;
    this.initRedis();
  }

  private initRedis() {
    try {
      const client = redisConfig.url 
        ? new Redis(redisConfig.url, {
            lazyConnect: true,
            maxRetriesPerRequest: 1,
          })
        : new Redis(redisConfig.host, redisConfig.port, {
            lazyConnect: true,
            maxRetriesPerRequest: 1,
          });

      client.on('error', (err: Error) => {
        console.warn('⚠️ Redis error:', err.message);
        this.redisAvailable = false;
      });

      client.on('ready', () => {
        console.log('✅ Conectado a Redis correctamente');
        this.redisAvailable = true;
      });

      client.connect().catch((err) => {
        console.log('ℹ️ Redis no disponible:', err.message);
        this.redisAvailable = false;
      });

      this.client = client;
    } catch (error: any) {
      console.log('ℹ️ Redis no disponible - operando sin caché');
      this.redisAvailable = false;
    }
  }

  private generateCacheKey(query: string): string {
    const hash = query.toLowerCase().trim().replace(/\s+/g, '_');
    return `query:${hash}`;
  }

  async get(query: string): Promise<CacheData | null> {
    if (!this.redisAvailable || !this.client) return null;

    try {
      const key = this.generateCacheKey(query);
      const data = await this.client.get(key);

      if (data) {
        console.log('📦 Cache hit');
        return JSON.parse(data) as CacheData;
      }
      console.log('📦 Cache miss');
      return null;
    } catch {
      return null;
    }
  }

  async set(query: string, data: CacheData): Promise<boolean> {
    if (!this.redisAvailable || !this.client) return false;

    try {
      const key = this.generateCacheKey(query);
      await this.client.setex(key, this.ttl, JSON.stringify(data));
      console.log('💾 Guardado en caché');
      return true;
    } catch {
      return false;
    }
  }

  async clear(): Promise<boolean> {
    if (!this.redisAvailable || !this.client) return false;

    try {
      await this.client.flushdb();
      return true;
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    if (this.client) await this.client.quit();
  }

  isAvailable(): boolean {
    return this.redisAvailable;
  }
}

export const cacheService = new CacheService();