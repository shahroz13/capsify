import { CapsifyApi } from '../../preload/preload';

declare global {
  interface Window {
    capsify: CapsifyApi;
  }
}

export {};
