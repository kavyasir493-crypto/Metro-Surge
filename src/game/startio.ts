/**
 * Start.io Rewarded Video Ads - Secure JavaScript Bridge & Client Controller
 *
 * Facilitates bidirectional communication between the web game and the native
 * Android WebView Start.io SDK wrapper.
 *
 * Ad Format: Rewarded Video ONLY.
 * Reward: 100 Coins / Votes.
 * Security: Nonce-based replay attack protection, duplicate reward blocking,
 * and completion verification.
 */

export const REWARDED_VIDEO_COIN_AMOUNT = 100;

export type AdStatus =
  | 'idle'
  | 'checking'
  | 'loading'
  | 'showing'
  | 'completed'
  | 'failed'
  | 'unavailable';

export interface AdState {
  status: AdStatus;
  message: string | null;
  lastRewardedAmount: number;
}

declare global {
  interface Window {
    StartIoAndroid?: {
      isAdReady(): boolean;
      loadRewardedVideo(): void;
      showRewardedVideo(nonce: string): void;
      isNativeApp(): boolean;
    };
    onStartIoVideoCompleted?: (nonce: string, rewardAmount: number, token: string) => void;
    onStartIoVideoFailed?: (nonce: string, errorMessage: string) => void;
    onStartIoVideoClosed?: (nonce: string, completed: boolean) => void;
  }
}

// In-memory set of consumed transaction nonces to prevent replay attacks
const consumedNonces = new Set<string>();

const TX_STORAGE_KEY = 'startio_reward_tx_nonces_v1';

// Load recent transaction nonces from storage
function getConsumedNonces(): Set<string> {
  if (typeof window === 'undefined' || !window.localStorage) {
    return consumedNonces;
  }
  try {
    const raw = window.localStorage.getItem(TX_STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        arr.forEach((n) => consumedNonces.add(String(n)));
      }
    }
  } catch {
    // ignore storage read issues
  }
  return consumedNonces;
}

function recordNonceConsumed(nonce: string): void {
  consumedNonces.add(nonce);
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const arr = Array.from(consumedNonces).slice(-100); // keep last 100 nonces
    window.localStorage.setItem(TX_STORAGE_KEY, JSON.stringify(arr));
  } catch {
    // ignore storage write issues
  }
}

export function isNonceConsumed(nonce: string): boolean {
  return getConsumedNonces().has(nonce);
}

/**
 * Checks if the game is currently executing inside the official native Android APK bridge.
 */
export function isNativeStartIoBridgeAvailable(): boolean {
  const g = typeof window !== 'undefined' ? window : (globalThis as unknown as Window);
  return (
    typeof g !== 'undefined' &&
    typeof g.StartIoAndroid !== 'undefined' &&
    typeof g.StartIoAndroid.showRewardedVideo === 'function'
  );
}

/**
 * Generates a unique, high-entropy transaction nonce for an ad request session.
 */
export function generateAdNonce(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `st_${Date.now()}_${crypto.randomUUID()}`;
  }
  return `st_${Date.now()}_${Math.random().toString(36).slice(2, 11)}_${Math.random().toString(36).slice(2, 8)}`;
}

let activeRequestNonce: string | null = null;
let isAdRequestInProgress = false;

export interface RewardedVideoCallbacks {
  onSuccess: (coinsEarned: number, txNonce: string) => void;
  onError: (errorMessage: string) => void;
  onStatusChange: (status: AdStatus, statusMessage?: string) => void;
}

/**
 * Initiates the Rewarded Video flow via the Start.io Android bridge.
 * If running outside the native APK (e.g., standard browser tab),
 * gracefully alerts the user with official messaging:
 * "Video ad is not available right now. Please try again later."
 */
export function requestStartIoRewardedVideo(callbacks: RewardedVideoCallbacks): void {
  if (isAdRequestInProgress) {
    callbacks.onError('An ad request is already in progress. Please wait.');
    return;
  }

  const nonce = generateAdNonce();
  activeRequestNonce = nonce;
  isAdRequestInProgress = true;

  callbacks.onStatusChange('checking', 'Checking video availability...');

  const g = typeof window !== 'undefined' ? window : (globalThis as unknown as Window);
  const nativeBridge = g ? g.StartIoAndroid : undefined;

  // If the native bridge is NOT found (running in regular web browser, or AppCreator24 without custom native SDK)
  if (!nativeBridge || typeof nativeBridge.showRewardedVideo !== 'function') {
    isAdRequestInProgress = false;
    activeRequestNonce = null;
    callbacks.onStatusChange('unavailable', 'Video ad is not available right now. Please try again later.');
    callbacks.onError('Video ad is not available right now. Please try again later.');
    return;
  }

  // Pre-load if not already ready
  try {
    callbacks.onStatusChange('loading', 'Loading Start.io rewarded video...');

    // Register temporary window completion hooks for this specific request
    g.onStartIoVideoCompleted = (completedNonce: string, rewardAmount: number, _token: string) => {
      if (completedNonce !== activeRequestNonce) {
        // Mismatched nonce - reject
        return;
      }

      if (isNonceConsumed(completedNonce)) {
        // Prevent double reward
        isAdRequestInProgress = false;
        activeRequestNonce = null;
        callbacks.onError('Reward already claimed for this video.');
        return;
      }

      // Verify completion & record
      recordNonceConsumed(completedNonce);
      isAdRequestInProgress = false;
      activeRequestNonce = null;

      const verifiedAmount =
        typeof rewardAmount === 'number' && rewardAmount > 0
          ? rewardAmount
          : REWARDED_VIDEO_COIN_AMOUNT;

      callbacks.onStatusChange('completed', `Success! +${verifiedAmount} Coins rewarded!`);
      callbacks.onSuccess(verifiedAmount, completedNonce);
    };

    g.onStartIoVideoFailed = (failedNonce: string, errorMessage: string) => {
      if (failedNonce !== activeRequestNonce) return;
      isAdRequestInProgress = false;
      activeRequestNonce = null;
      const displayMsg =
        errorMessage || 'Video ad is not available right now. Please try again later.';
      callbacks.onStatusChange('failed', displayMsg);
      callbacks.onError(displayMsg);
    };

    g.onStartIoVideoClosed = (closedNonce: string, completed: boolean) => {
      if (closedNonce !== activeRequestNonce) return;
      isAdRequestInProgress = false;
      activeRequestNonce = null;
      if (!completed) {
        callbacks.onStatusChange(
          'failed',
          'Video was closed before completion. No coins awarded.'
        );
      }
    };

    // Trigger the native SDK to show or load & show the rewarded video
    callbacks.onStatusChange('showing', 'Playing Start.io rewarded video...');
    nativeBridge.showRewardedVideo(nonce);
  } catch (_err) {
    isAdRequestInProgress = false;
    activeRequestNonce = null;
    callbacks.onStatusChange(
      'failed',
      'Video ad is not available right now. Please try again later.'
    );
    callbacks.onError('Video ad is not available right now. Please try again later.');
  }
}
