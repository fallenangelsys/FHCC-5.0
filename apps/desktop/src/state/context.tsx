import { createContext, useContext } from 'react';
import type { DesktopApi } from '../api/desktop.js';

export interface ApiContextValue {
  api: DesktopApi;
}

export const ApiContext = createContext<ApiContextValue | null>(null);

export function useApi(): DesktopApi {
  const ctx = useContext(ApiContext);
  if (!ctx) throw new Error('ApiContext fehlt.');
  return ctx.api;
}
