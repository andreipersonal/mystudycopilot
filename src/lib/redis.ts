import Redis from 'ioredis';

// Redis client configuration
let redis: Redis | null = null;

// Initialize Redis client with fallback for development
export function getRedisClient(): Redis | null {
  // Skip Redis in development if not configured
  if (process.env.NODE_ENV === 'development' && !process.env.REDIS_URL) {
    return null;
  }

  if (!redis) {
    try {
      const redisUrl = process.env.REDIS_URL || process.env.REDIS_CONNECTION_STRING;
      
      if (!redisUrl) {
        console.warn('Redis URL not configured, caching will be disabled');
        return null;
      }

      redis = new Redis(redisUrl, {
        enableReadyCheck: false,
        maxRetriesPerRequest: 3,
        lazyConnect: true
      });

      // Set up error handling after creation
      redis.on('error', (error: Error) => {
        console.warn('Redis connection error:', error.message);
      });

      // Test connection
      redis.ping().catch((error) => {
        console.warn('Redis ping failed:', error.message);
        redis = null;
      });

    } catch (error) {
      console.warn('Failed to initialize Redis:', error);
      redis = null;
    }
  }

  return redis;
}

// Cache utility functions with fallback
export async function cacheGet(key: string): Promise<string | null> {
  try {
    const client = getRedisClient();
    if (!client) return null;
    
    return await client.get(key);
  } catch (error) {
    console.warn('Cache get error:', error);
    return null;
  }
}

export async function cacheSet(
  key: string, 
  value: string, 
  ttlSeconds: number = 300
): Promise<boolean> {
  try {
    const client = getRedisClient();
    if (!client) return false;
    
    await client.setex(key, ttlSeconds, value);
    return true;
  } catch (error) {
    console.warn('Cache set error:', error);
    return false;
  }
}

export async function cacheDel(key: string): Promise<boolean> {
  try {
    const client = getRedisClient();
    if (!client) return false;
    
    await client.del(key);
    return true;
  } catch (error) {
    console.warn('Cache delete error:', error);
    return false;
  }
}

// Cache with JSON serialization
export async function cacheGetJSON<T>(key: string): Promise<T | null> {
  try {
    const cached = await cacheGet(key);
    if (!cached) return null;
    
    return JSON.parse(cached) as T;
  } catch (error) {
    console.warn('Cache JSON get error:', error);
    return null;
  }
}

export async function cacheSetJSON<T>(
  key: string, 
  value: T, 
  ttlSeconds: number = 300
): Promise<boolean> {
  try {
    const serialized = JSON.stringify(value);
    return await cacheSet(key, serialized, ttlSeconds);
  } catch (error) {
    console.warn('Cache JSON set error:', error);
    return false;
  }
}

// Cleanup function
export async function closeRedisConnection(): Promise<void> {
  if (redis) {
    try {
      await redis.quit();
      redis = null;
    } catch (error) {
      console.warn('Error closing Redis connection:', error);
    }
  }
}