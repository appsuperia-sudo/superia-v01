/**
 * 📋 CALL LOG PLUGIN WEB - Mock
 */

import type { CallLogPlugin, AndroidCallLog } from './CallLogPlugin';

export class CallLogPluginWeb implements CallLogPlugin {
  private mockCalls: AndroidCallLog[] = [
    {
      id: '1',
      phoneNumber: '0612345678',
      contactName: 'Client Test 1',
      type: 'incoming',
      duration: 125,
      timestamp: Date.now() - 3600000,
      date: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: '2',
      phoneNumber: '0698765432',
      contactName: 'Client Test 2',
      type: 'outgoing',
      duration: 245,
      timestamp: Date.now() - 7200000,
      date: new Date(Date.now() - 7200000).toISOString(),
    },
    {
      id: '3',
      phoneNumber: '0655443322',
      type: 'missed',
      duration: 0,
      timestamp: Date.now() - 10800000,
      date: new Date(Date.now() - 10800000).toISOString(),
    },
  ];

  async checkPermissions(): Promise<{ granted: boolean }> {
    console.log('[CallLogPlugin Web] checkPermissions');
    return { granted: true };
  }

  async requestPermissions(): Promise<{ granted: boolean }> {
    console.log('[CallLogPlugin Web] requestPermissions');
    return { granted: true };
  }

  async getCallLogs(options: {
    limit?: number;
    startDate?: number;
    endDate?: number;
  }): Promise<{ calls: AndroidCallLog[] }> {
    console.log('[CallLogPlugin Web] getCallLogs', options);

    let filtered = [...this.mockCalls];

    if (options.startDate) {
      filtered = filtered.filter(c => c.timestamp >= options.startDate!);
    }

    if (options.endDate) {
      filtered = filtered.filter(c => c.timestamp <= options.endDate!);
    }

    if (options.limit) {
      filtered = filtered.slice(0, options.limit);
    }

    return { calls: filtered };
  }

  async getCallsFromNumber(options: {
    phoneNumber: string;
    limit?: number;
  }): Promise<{ calls: AndroidCallLog[] }> {
    console.log('[CallLogPlugin Web] getCallsFromNumber', options);

    const filtered = this.mockCalls.filter(
      c => c.phoneNumber === options.phoneNumber
    );

    return {
      calls: options.limit ? filtered.slice(0, options.limit) : filtered,
    };
  }

  async getMissedCalls(options: {
    limit?: number;
  }): Promise<{ calls: AndroidCallLog[] }> {
    console.log('[CallLogPlugin Web] getMissedCalls', options);

    const missed = this.mockCalls.filter(c => c.type === 'missed');

    return {
      calls: options.limit ? missed.slice(0, options.limit) : missed,
    };
  }
}
