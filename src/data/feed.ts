/**
 * Keeps prices live while the app is on screen: SignalR (/rateHub) first, a plain request whenever it goes quiet.
 * In the background everything stops, so the phone and the site do no work for a closed app.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HttpTransportType, HubConnectionBuilder, HubConnectionState, LogLevel, type HubConnection } from '@microsoft/signalr';
import { AppState } from 'react-native';

import { getJson, SITE } from './api';
import { applyLive, lastResponse, LIVE_FOR_MS, markFailed, markOffline } from './quotes';
import type { LiveResponse } from './types';

const CACHE = 'seri.last-prices';
const QUIET_MS = 6000;
const TICK_MS = 3000;
const RETRY_HUB_MS = 20_000;

let hub: HubConnection | null = null;
let hubTriedAt = 0;
let timer: ReturnType<typeof setInterval> | null = null;
let heardAt = 0;
let savedAt = 0;
let polling: Promise<boolean> | null = null;

function heard(live: LiveResponse | null) {
  if (!applyLive(live)) return false;
  const now = Date.now();
  heardAt = now;
  if (now - savedAt > 15_000) {
    savedAt = now;
    save();
  }
  return true;
}

function save() {
  const live = lastResponse();
  if (live) AsyncStorage.setItem(CACHE, JSON.stringify(live)).catch(() => {});
}

/** One plain request; calls made meanwhile share it. True when prices arrived. */
export function refresh(): Promise<boolean> {
  polling ??= getJson<LiveResponse>('/api/quotes/live')
    .then(heard, () => false)
    .then(ok => {
      if (!ok && Date.now() - heardAt > LIVE_FOR_MS) markFailed();
      return ok;
    })
    .finally(() => {
      polling = null;
    });
  return polling;
}

function connect() {
  if (hub && hub.state !== HubConnectionState.Disconnected) return;
  if (Date.now() - hubTriedAt < RETRY_HUB_MS) return;
  hubTriedAt = Date.now();
  hub ??= build();
  hub.start().catch(() => {});
}

function build() {
  const h = new HubConnectionBuilder()
    .withUrl(`${SITE}/rateHub`, { transport: HttpTransportType.WebSockets, withCredentials: false })
    .configureLogging(LogLevel.None)
    .build();
  h.on('quotesUpdated', (live: LiveResponse) => heard(live));
  // Older message of the same hub; registered so it is not reported as unknown.
  h.on('UpdateRates', () => {});
  return h;
}

function tick() {
  const quiet = Date.now() - heardAt;
  if (quiet > LIVE_FOR_MS) markOffline();
  if (quiet > QUIET_MS) refresh();
  connect();
}

function resume() {
  if (timer) return;
  timer = setInterval(tick, TICK_MS);
  hubTriedAt = 0;
  refresh();
  connect();
}

function pause() {
  if (timer) clearInterval(timer);
  timer = null;
  save();
  hub?.stop().catch(() => {});
}

/** Shows the last saved prices at once (marked with their time), then goes live. */
export function startFeed(): () => void {
  let stopped = false;
  AsyncStorage.getItem(CACHE)
    .then(raw => {
      if (raw && !stopped && !heardAt) applyLive(JSON.parse(raw) as LiveResponse, false);
    })
    .catch(() => {});
  resume();
  const sub = AppState.addEventListener('change', state => {
    if (state === 'active') resume();
    else if (state === 'background') pause();
  });
  return () => {
    stopped = true;
    sub.remove();
    pause();
  };
}
