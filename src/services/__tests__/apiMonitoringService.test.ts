import { describe, it, expect, beforeEach, vi } from 'vitest';
import { apiMonitoring } from '../apiMonitoringService';

describe('ApiMonitoringService', () => {
  beforeEach(() => {
    // Reset service complètement avant chaque test
    vi.clearAllMocks();
    apiMonitoring.reset();
  });

  describe('recordApiCall', () => {
    it('should record an API call correctly', () => {
      apiMonitoring.recordApiCall({
        model: 'llama-3.1-sonar-large-128k-online',
        promptTokens: 100,
        completionTokens: 200,
        totalTokens: 300,
        cached: false,
        endpoint: 'chat',
        duration: 1500,
      });

      const stats = apiMonitoring.getStats();
      expect(stats.totalCalls).toBe(1);
      expect(stats.totalTokens).toBe(300);
    });

    it('should calculate cost correctly', () => {
      apiMonitoring.recordApiCall({
        model: 'llama-3.1-sonar-large-128k-online',
        promptTokens: 500000,
        completionTokens: 500000,
        totalTokens: 1000000, // 1M tokens
        cached: false,
        endpoint: 'chat',
        duration: 2000,
      });

      const stats = apiMonitoring.getStats();
      // Cost for sonar-large is 0.001€ per 1M tokens
      expect(stats.estimatedCostTotal).toBeCloseTo(0.001, 4);
    });

    it('should track cache hits separately', () => {
      // Real API call
      apiMonitoring.recordApiCall({
        model: 'llama-3.1-8b-instruct',
        promptTokens: 100,
        completionTokens: 100,
        totalTokens: 200,
        cached: false,
        endpoint: 'chat',
        duration: 1000,
      });

      // Cached call (0 tokens)
      apiMonitoring.recordApiCall({
        model: 'llama-3.1-8b-instruct',
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        cached: true,
        endpoint: 'chat',
        duration: 50,
      });

      const stats = apiMonitoring.getStats();
      expect(stats.totalCalls).toBe(2);
      expect(stats.cacheHitRate).toBe(50); // 1 sur 2 = 50%
    });
  });

  describe('getStats', () => {
    it('should return correct budget usage percent', () => {
      // Simulate spending 2.5€ out of 5€ budget
      apiMonitoring.recordApiCall({
        model: 'llama-3.1-sonar-large-128k-online',
        promptTokens: 1250000000,
        completionTokens: 1250000000,
        totalTokens: 2500000000, // 2.5B tokens = 2.5€
        cached: false,
        endpoint: 'chat',
        duration: 5000,
      });

      const stats = apiMonitoring.getStats();
      expect(stats.budgetUsagePercent).toBeCloseTo(50, 0); // 50%
      expect(stats.remainingBudget).toBeCloseTo(2.5, 1);
    });

    it('should calculate average tokens per call', () => {
      apiMonitoring.recordApiCall({
        model: 'llama-3.1-8b-instruct',
        promptTokens: 100,
        completionTokens: 100,
        totalTokens: 200,
        cached: false,
        endpoint: 'chat',
        duration: 1000,
      });

      apiMonitoring.recordApiCall({
        model: 'llama-3.1-8b-instruct',
        promptTokens: 200,
        completionTokens: 200,
        totalTokens: 400,
        cached: false,
        endpoint: 'chat',
        duration: 1500,
      });

      const stats = apiMonitoring.getStats();
      expect(stats.averageTokensPerCall).toBe(300); // (200 + 400) / 2
    });

    it('should track costs by model', () => {
      apiMonitoring.recordApiCall({
        model: 'llama-3.1-sonar-large-128k-online',
        promptTokens: 500000,
        completionTokens: 500000,
        totalTokens: 1000000,
        cached: false,
        endpoint: 'chat',
        duration: 2000,
      });

      apiMonitoring.recordApiCall({
        model: 'llama-3.1-8b-instruct',
        promptTokens: 500000,
        completionTokens: 500000,
        totalTokens: 1000000,
        cached: false,
        endpoint: 'assistant',
        duration: 1500,
      });

      const stats = apiMonitoring.getStats();
      expect(stats.callsByModel['llama-3.1-sonar-large-128k-online']).toBe(1);
      expect(stats.callsByModel['llama-3.1-8b-instruct']).toBe(1);
      expect(stats.costByModel['llama-3.1-sonar-large-128k-online']).toBeCloseTo(0.001, 4);
      expect(stats.costByModel['llama-3.1-8b-instruct']).toBeCloseTo(0.0001, 4);
    });
  });

  describe('canMakeApiCall', () => {
    it('should allow calls when budget under 95%', () => {
      // Small call - well under budget
      apiMonitoring.recordApiCall({
        model: 'llama-3.1-8b-instruct',
        promptTokens: 100,
        completionTokens: 100,
        totalTokens: 200,
        cached: false,
        endpoint: 'chat',
        duration: 1000,
      });

      expect(apiMonitoring.canMakeApiCall()).toBe(true);
    });

    it('should block calls when budget at 95%+', () => {
      // Simulate spending 4.8€ (96% of 5€)
      apiMonitoring.recordApiCall({
        model: 'llama-3.1-sonar-large-128k-online',
        promptTokens: 2400000000,
        completionTokens: 2400000000,
        totalTokens: 4800000000, // 4.8B tokens = 4.8€
        cached: false,
        endpoint: 'chat',
        duration: 10000,
      });

      expect(apiMonitoring.canMakeApiCall()).toBe(false);
    });
  });

  describe('getRecentCalls', () => {
    it('should return recent calls in reverse order', () => {
      apiMonitoring.recordApiCall({
        model: 'llama-3.1-8b-instruct',
        promptTokens: 100,
        completionTokens: 100,
        totalTokens: 200,
        cached: false,
        endpoint: 'chat',
        duration: 1000,
      });

      apiMonitoring.recordApiCall({
        model: 'llama-3.1-8b-instruct',
        promptTokens: 150,
        completionTokens: 150,
        totalTokens: 300,
        cached: false,
        endpoint: 'assistant',
        duration: 1200,
      });

      const recent = apiMonitoring.getRecentCalls(10);
      expect(recent.length).toBe(2);
      expect(recent[0].totalTokens).toBe(300); // Most recent first
      expect(recent[1].totalTokens).toBe(200);
    });

    it('should limit results to specified count', () => {
      for (let i = 0; i < 10; i++) {
        apiMonitoring.recordApiCall({
          model: 'llama-3.1-8b-instruct',
          promptTokens: 100,
          completionTokens: 100,
          totalTokens: 200,
          cached: false,
          endpoint: 'chat',
          duration: 1000,
        });
      }

      const recent = apiMonitoring.getRecentCalls(5);
      expect(recent.length).toBe(5);
    });
  });

  describe('exportData', () => {
    it('should export data as JSON string', () => {
      apiMonitoring.recordApiCall({
        model: 'llama-3.1-8b-instruct',
        promptTokens: 100,
        completionTokens: 100,
        totalTokens: 200,
        cached: false,
        endpoint: 'chat',
        duration: 1000,
      });

      const exported = apiMonitoring.exportData();
      expect(() => JSON.parse(exported)).not.toThrow();

      const data = JSON.parse(exported);
      expect(data).toHaveProperty('calls');
      expect(data).toHaveProperty('stats');
      expect(data).toHaveProperty('exportDate');
      expect(Array.isArray(data.calls)).toBe(true);
    });
  });
});
