export class AsyncQueue {
  private pendingTasks: Map<string, Promise<unknown>>;
  private processing: Set<string>;

  constructor() {
    this.pendingTasks = new Map();
    this.processing = new Set();
  }

  async enqueue<T>(id: string, task: () => Promise<T>): Promise<T> {
    // If a request for the same ID is already in progress, wait for it
    const existingTask = this.pendingTasks.get(id);

    if (existingTask) {
      return existingTask as Promise<T>;
    }

    // Create and store the promise
    const promise = (async () => {
      try {
        this.processing.add(id);

        const result = await task();

        return result;
      } finally {
        this.processing.delete(id);
        this.pendingTasks.delete(id);
      }
    })();

    this.pendingTasks.set(id, promise);

    return promise;
  }

  isProcessing(id: string): boolean {
    return this.processing.has(id);
  }

  getPendingCount(): number {
    return this.pendingTasks.size;
  }

  getProcessingCount(): number {
    return this.processing.size;
  }
}
