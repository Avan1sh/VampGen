import { describe, it, expect } from 'vitest';
import { withColdStartTimeouts } from './databaseUrl';

describe('withColdStartTimeouts', () => {
  it('adds the timeouts to a URL without a query string', () => {
    expect(withColdStartTimeouts('postgresql://u:p@host/db')).toBe(
      'postgresql://u:p@host/db?connect_timeout=15&pool_timeout=20'
    );
  });

  it('keeps existing parameters and an encoded password intact', () => {
    expect(withColdStartTimeouts('postgresql://u:p%40ss@host/db?sslmode=require')).toBe(
      'postgresql://u:p%40ss@host/db?sslmode=require&connect_timeout=15&pool_timeout=20'
    );
  });

  it('never overrides a timeout that was set explicitly', () => {
    expect(withColdStartTimeouts('postgresql://u:p@host/db?connect_timeout=30')).toBe(
      'postgresql://u:p@host/db?connect_timeout=30&pool_timeout=20'
    );
  });
});
