import { Platform } from 'react-native';

import { storage } from '@/utils/storage';

/** Apple Guideline 5.1.1: retrasar el login en iOS hasta que sea necesario. */
export function allowsDeferredLogin(): boolean {
  return Platform.OS === 'ios';
}

export function isMainAppRoute(segment: string | undefined): boolean {
  return segment === '(main)' || segment === undefined;
}

export async function hasAuthSession(): Promise<boolean> {
  return !!(await storage.getToken());
}

export async function requiresLoginToPlay(): Promise<boolean> {
  if (!allowsDeferredLogin()) return false;
  return !(await hasAuthSession());
}
