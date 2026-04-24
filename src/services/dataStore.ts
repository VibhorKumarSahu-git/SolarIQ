/**
 * Data Store Service — Persists user-specific data.
 * When connecting a real backend, replace with API calls.
 */

import { Appliance } from '../types';

function userKey(userId: string, suffix: string): string {
  return `cleantech_${userId}_${suffix}`;
}

export function saveAppliances(userId: string, appliances: Appliance[]) {
  localStorage.setItem(userKey(userId, 'appliances'), JSON.stringify(appliances));
}

export function loadAppliances(userId: string): Appliance[] {
  try {
    const raw = localStorage.getItem(userKey(userId, 'appliances'));
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function saveCity(userId: string, city: string) {
  localStorage.setItem(userKey(userId, 'city'), city);
}

export function loadCity(userId: string): string {
  return localStorage.getItem(userKey(userId, 'city')) || '';
}

export function saveNetMetering(userId: string, enabled: boolean) {
  localStorage.setItem(userKey(userId, 'netmetering'), JSON.stringify(enabled));
}

export function loadNetMetering(userId: string): boolean {
  try {
    const raw = localStorage.getItem(userKey(userId, 'netmetering'));
    return raw ? JSON.parse(raw) : false;
  } catch { return false; }
}

export function saveMonthlyBill(userId: string, bill: number) {
  localStorage.setItem(userKey(userId, 'monthlybill'), JSON.stringify(bill));
}

export function loadMonthlyBill(userId: string): number | null {
  try {
    const raw = localStorage.getItem(userKey(userId, 'monthlybill'));
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function clearAllUserData(userId: string) {
  const suffixes = ['appliances', 'city', 'netmetering', 'monthlybill'];
  suffixes.forEach(s => localStorage.removeItem(userKey(userId, s)));
}
