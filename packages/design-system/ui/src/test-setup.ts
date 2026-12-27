import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Clean up DOM and portals after each test to prevent Radix Portal / FocusGuard leaks
afterEach(() => {
  cleanup();
  if (typeof document !== 'undefined') {
    document.body.innerHTML = '';
  }
});

// JSDOM mock for ResizeObserver required by Radix UI (Slider, etc.)
if (typeof globalThis !== 'undefined') {
  (globalThis as any).ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// JSDOM mock for document.elementFromPoint required by input-otp
if (typeof document !== 'undefined' && !document.elementFromPoint) {
  document.elementFromPoint = () => null;
}

// JSDOM mock for window.matchMedia (used by useMediaQuery / usePrefersReducedMotion)
if (typeof window !== 'undefined' && !window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

// JSDOM layout mocks for Radix UI Popper / Floating UI positioning calculations
if (typeof window !== 'undefined') {
  if (!window.DOMRect) {
    (window as any).DOMRect = class DOMRect {
      bottom = 40;
      left = 0;
      right = 120;
      top = 0;
      width = 120;
      height = 40;
      x = 0;
      y = 0;
      constructor(x = 0, y = 0, width = 120, height = 40) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.top = y;
        this.left = x;
        this.right = x + width;
        this.bottom = y + height;
      }
      toJSON() {
        return JSON.stringify(this);
      }
    };
  }

  if (typeof Element !== 'undefined') {
    Element.prototype.getBoundingClientRect = () => ({
      width: 120,
      height: 40,
      top: 0,
      left: 0,
      bottom: 40,
      right: 120,
      x: 0,
      y: 0,
      toJSON: () => {},
    });

    Element.prototype.getClientRects = () =>
      [
        {
          width: 120,
          height: 40,
          top: 0,
          left: 0,
          bottom: 40,
          right: 120,
          x: 0,
          y: 0,
          toJSON: () => {},
        },
      ] as unknown as DOMRectList;

    Element.prototype.scrollIntoView = () => {};
    Element.prototype.hasPointerCapture = () => false;
    Element.prototype.setPointerCapture = () => {};
    Element.prototype.releasePointerCapture = () => {};
  }

  if (typeof HTMLElement !== 'undefined') {
    Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
      get() {
        return this.parentNode;
      },
    });
  }
}
