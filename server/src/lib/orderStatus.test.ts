import { describe, it, expect } from 'vitest';
import {
  canTransition,
  isOrderStatus,
  nextStatuses,
  trackingProgress,
  TRACKING_STEPS,
} from './orderStatus';

describe('isOrderStatus', () => {
  it('accepts known statuses', () => {
    expect(isOrderStatus('PAID')).toBe(true);
    expect(isOrderStatus('DELIVERED')).toBe(true);
  });

  it('rejects anything else, including lowercase', () => {
    expect(isOrderStatus('paid')).toBe(false);
    expect(isOrderStatus('REFUNDED')).toBe(false);
    expect(isOrderStatus(undefined)).toBe(false);
    expect(isOrderStatus(3)).toBe(false);
  });
});

describe('canTransition', () => {
  it('allows the normal fulfilment path', () => {
    expect(canTransition('PENDING', 'PAID')).toBe(true);
    expect(canTransition('PAID', 'SHIPPED')).toBe(true);
    expect(canTransition('SHIPPED', 'DELIVERED')).toBe(true);
  });

  it('never allows moving backwards', () => {
    expect(canTransition('SHIPPED', 'PAID')).toBe(false);
    expect(canTransition('DELIVERED', 'SHIPPED')).toBe(false);
    expect(canTransition('PAID', 'PENDING')).toBe(false);
  });

  it('never allows skipping a step', () => {
    expect(canTransition('PENDING', 'SHIPPED')).toBe(false);
    expect(canTransition('PAID', 'DELIVERED')).toBe(false);
  });

  it('treats delivered and cancelled as terminal', () => {
    expect(canTransition('DELIVERED', 'CANCELLED')).toBe(false);
    expect(canTransition('CANCELLED', 'PAID')).toBe(false);
    expect(nextStatuses('DELIVERED')).toEqual([]);
    expect(nextStatuses('CANCELLED')).toEqual([]);
  });

  it('allows cancelling only before dispatch', () => {
    expect(canTransition('PENDING', 'CANCELLED')).toBe(true);
    expect(canTransition('PAID', 'CANCELLED')).toBe(true);
    // Once it is on a van, cancelling is a returns problem, not a status flip.
    expect(canTransition('SHIPPED', 'CANCELLED')).toBe(false);
  });
});

describe('trackingProgress', () => {
  it('reports position along the fulfilment path', () => {
    expect(trackingProgress('PENDING')).toBe(0);
    expect(trackingProgress('PAID')).toBe(1);
    expect(trackingProgress('SHIPPED')).toBe(2);
    expect(trackingProgress('DELIVERED')).toBe(TRACKING_STEPS.length - 1);
  });

  it('puts cancelled orders outside the tracker', () => {
    expect(trackingProgress('CANCELLED')).toBe(-1);
  });
});
