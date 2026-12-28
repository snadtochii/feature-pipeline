import '@testing-library/jest-dom/vitest';

if (typeof window !== 'undefined') {
  stubWhatJsdomLacks();
}

function stubWhatJsdomLacks(): void {
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView ??= () => {};
  window.ResizeObserver ??= class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  };
}
