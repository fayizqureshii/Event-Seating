interface RateLimitEntry {
  tokens: number;
  lastRefill: number;
  burstTokens: number;
  lastBurstReset: number;
}

export class TokenBucketRateLimiter {
  private buckets: Map<string, RateLimitEntry>;
  private readonly maxTokens: number;
  private readonly refillRate: number; // tokens per ms
  private readonly burstCapacity: number;
  private readonly burstWindow: number; // ms

  constructor(
    maxRequestsPerMinute: number = 10,
    burstCapacity: number = 5,
    burstWindowSeconds: number = 10
  ) {
    this.buckets = new Map();
    this.maxTokens = maxRequestsPerMinute;
    this.refillRate = maxRequestsPerMinute / 60000; // per millisecond
    this.burstCapacity = burstCapacity;
    this.burstWindow = burstWindowSeconds * 1000;

    // Cleanup old entries every minute
    setInterval(() => this.cleanup(), 60000);
  }

  tryConsume(identifier: string): boolean {
    const now = Date.now();
    let entry = this.buckets.get(identifier);

    if (!entry) {
      entry = {
        tokens: this.maxTokens - 1,
        lastRefill: now,
        burstTokens: this.burstCapacity - 1,
        lastBurstReset: now,
      };
      this.buckets.set(identifier, entry);
      return true;
    }

    // Check burst window
    if (now - entry.lastBurstReset > this.burstWindow) {
      entry.burstTokens = this.burstCapacity;
      entry.lastBurstReset = now;
    }

    // Refill tokens based on time elapsed
    const timeSinceRefill = now - entry.lastRefill;
    const tokensToAdd = timeSinceRefill * this.refillRate;
    entry.tokens = Math.min(this.maxTokens, entry.tokens + tokensToAdd);
    entry.lastRefill = now;

    // Try to consume from burst first
    if (entry.burstTokens > 0) {
      entry.burstTokens--;
      this.buckets.set(identifier, entry);
      return true;
    }

    // Try to consume from regular bucket
    if (entry.tokens >= 1) {
      entry.tokens--;
      this.buckets.set(identifier, entry);
      return true;
    }

    return false;
  }

  private cleanup(): void {
    const now = Date.now();
    const entriesToDelete: string[] = [];

    for (const [key, entry] of this.buckets.entries()) {
      // Remove entries that haven't been used in 5 minutes
      if (now - entry.lastRefill > 300000) {
        entriesToDelete.push(key);
      }
    }

    entriesToDelete.forEach((key) => this.buckets.delete(key));
  }

  reset(identifier: string): void {
    this.buckets.delete(identifier);
  }

  resetAll(): void {
    this.buckets.clear();
  }
}
