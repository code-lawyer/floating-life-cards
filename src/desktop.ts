// Only the packaged desktop application provides these two capabilities.
declare global {
  interface Window {
    floatingLifeDesktop?: {
      flushStorage(): void;
      interrupted(): Promise<boolean>;
    };
  }
}

export const desktop = globalThis.window?.floatingLifeDesktop;
