import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { Rain } from './rain';

const ctx = {
  setTransform: vi.fn(),
  clearRect: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  stroke: vi.fn(),
  fillRect: vi.fn(),
};
let onVisibility: (entries: { isIntersecting: boolean }[]) => void;
let requestFrame: ReturnType<typeof vi.fn>;
let cancelFrame: ReturnType<typeof vi.fn>;

function stubEnvironment({ reducedMotion = false } = {}) {
  vi.stubGlobal('matchMedia', () => ({
    matches: reducedMotion,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

beforeEach(() => {
  requestFrame = vi.fn(() => 7);
  cancelFrame = vi.fn();
  vi.stubGlobal('requestAnimationFrame', requestFrame);
  vi.stubGlobal('cancelAnimationFrame', cancelFrame);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: typeof onVisibility) { onVisibility = callback; }
    observe() {}
    disconnect() {}
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue(
    { width: 1000, height: 800 } as DOMRect
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Rain', () => {
  it('animates only while on screen, and stops when unmounted', () => {
    stubEnvironment();
    const { unmount } = render(<Rain />);
    expect(requestFrame).not.toHaveBeenCalled();

    onVisibility([{ isIntersecting: true }]);
    expect(requestFrame).toHaveBeenCalledTimes(1);

    onVisibility([{ isIntersecting: false }]);
    expect(cancelFrame).toHaveBeenLastCalledWith(7);
    expect(requestFrame).toHaveBeenCalledTimes(1);

    onVisibility([{ isIntersecting: true }]);
    cancelFrame.mockClear();
    unmount();
    expect(cancelFrame).toHaveBeenCalledWith(7);
  });

  it('shows a still frame when the visitor prefers reduced motion', () => {
    stubEnvironment({ reducedMotion: true });
    render(<Rain />);
    onVisibility([{ isIntersecting: true }]);
    expect(ctx.stroke).toHaveBeenCalled();
    expect(requestFrame).not.toHaveBeenCalled();
  });

  it('falls straight down at angle 0 and leans right at a positive angle', () => {
    stubEnvironment();
    /** Horizontal distance from the tail of the first streak to its head. */
    const lean = () => ctx.lineTo.mock.calls[0][0] - ctx.moveTo.mock.calls[0][0];

    const { unmount } = render(<Rain angle={0} gust={0} />);
    expect(lean()).toBeCloseTo(0);
    unmount();

    vi.clearAllMocks();
    render(<Rain angle={30} gust={0} />);
    expect(lean()).toBeGreaterThan(0);
  });

  it('stays out of the way of clicks and screen readers', () => {
    stubEnvironment();
    const { container } = render(<Rain className="fixed" />);
    const root = container.firstElementChild!;
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).toHaveClass('pointer-events-none', 'fixed');
    expect(root).not.toHaveClass('relative');
  });
});
