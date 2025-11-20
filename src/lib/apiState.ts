import { LRUCache } from './cache';
import { TokenBucketRateLimiter } from './rateLimiter';
import { AsyncQueue } from './queue';

export interface User {
  id: number;
  name: string;
  email: string;
}

// Mock user data
export const mockUsers: Record<number, User> = {
  1: { id: 1, name: 'John Doe', email: 'john@example.com' },
  2: { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
  3: { id: 3, name: 'Alice Johnson', email: 'alice@example.com' },
};

// Shared instances
export const userCache = new LRUCache<User>(100, 60);
export const rateLimiter = new TokenBucketRateLimiter(10, 5, 10);
export const requestQueue = new AsyncQueue();
export const responseTimes: number[] = [];

// Simulate database fetch with 200ms delay
export async function fetchUserFromDB(id: number): Promise<User | null> {
  await new Promise((resolve) => setTimeout(resolve, 200));
  return mockUsers[id] || null;
}

export function addResponseTime(time: number): void {
  responseTimes.push(time);
  if (responseTimes.length > 100) responseTimes.shift();
}

export function getAverageResponseTime(): number {
  if (responseTimes.length === 0) return 0;
  const sum = responseTimes.reduce((a, b) => a + b, 0);
  return Math.round(sum / responseTimes.length);
}
