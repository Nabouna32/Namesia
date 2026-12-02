declare global {
  interface CloudflareEnv {
    SEARCH_METRICS_RATE_LIMITER: {
      limit(options: { key: string; delta?: number }): Promise<{ success: boolean }>;
    };
  }
}

export {};
