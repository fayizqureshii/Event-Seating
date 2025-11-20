interface CacheEntry<T> {
  value: T;
  timestamp: number;
}

interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  totalRequests: number;
}

export class LRUCache<T> {
  private cache: Map<string, CacheEntry<T>>;
  private readonly maxSize: number;
  private readonly ttl: number;
  private stats: CacheStats;

  constructor(maxSize: number = 100, ttlSeconds: number = 60) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.ttl = ttlSeconds * 1000; // Convert to milliseconds
    this.stats = { hits: 0, misses: 0, size: 0, totalRequests: 0 };

    // Background task to clear stale entries every 10 seconds
    setInterval(() => this.clearStaleEntries(), 10000);
  }

  get(key: string): T | null {
    this.stats.totalRequests++;
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Check if entry is expired
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      this.stats.misses++;
      this.stats.size = this.cache.size;
      return null;
    }

    // Move to end (most recently used)
    this.cache.delete(key);
    this.cache.set(key, entry);
    this.stats.hits++;

    return entry.value;
  }

  set(key: string, value: T): void {
    // If key exists, delete it first to update position
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }

    // If cache is full, remove least recently used (first item)
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }

    this.cache.set(key, {
      value,
      timestamp: Date.now(),
    });

    this.stats.size = this.cache.size;
  }

  delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    this.stats.size = this.cache.size;
    return deleted;
  }

  clear(): void {
    this.cache.clear();
    this.stats.size = 0;
  }

  private clearStaleEntries(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.ttl) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach((key) => this.cache.delete(key));
    this.stats.size = this.cache.size;
  }

  getStats(): CacheStats {
    return {
      ...this.stats,
      size: this.cache.size,
    };
  }

  resetStats(): void {
    this.stats = { hits: 0, misses: 0, size: this.cache.size, totalRequests: 0 };
  }
}
