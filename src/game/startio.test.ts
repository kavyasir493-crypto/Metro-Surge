import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REWARDED_VIDEO_COIN_AMOUNT,
  generateAdNonce,
  isNativeStartIoBridgeAvailable,
  isNonceConsumed,
  requestStartIoRewardedVideo,
} from './startio';
import { awardRewardedVideoCoins } from './storage';
import { createDefaultSaveData } from './data';

test('Start.io reward constant is exactly 100 coins', () => {
  assert.equal(REWARDED_VIDEO_COIN_AMOUNT, 100);
});

test('generateAdNonce generates unique nonces for each ad session', () => {
  const nonce1 = generateAdNonce();
  const nonce2 = generateAdNonce();
  assert.ok(nonce1.startsWith('st_'));
  assert.ok(nonce2.startsWith('st_'));
  assert.notEqual(nonce1, nonce2);
  assert.ok(nonce1.length > 10);
});

test('awardRewardedVideoCoins grants exact promised coins and updates balance', () => {
  const initialSave = createDefaultSaveData();
  const startCoins = initialSave.votes;
  const startTotal = initialSave.totalVotes;
  const nonce = generateAdNonce();

  const res = awardRewardedVideoCoins(initialSave, 100, nonce);
  assert.equal(res.ok, true);
  assert.equal(res.votesAdded, 100);
  assert.equal(res.save.votes, startCoins + 100);
  assert.equal(res.save.totalVotes, startTotal + 100);
});

test('awardRewardedVideoCoins rejects invalid nonces and non-positive rewards', () => {
  const initialSave = createDefaultSaveData();

  const emptyNonceRes = awardRewardedVideoCoins(initialSave, 100, '');
  assert.equal(emptyNonceRes.ok, false);
  assert.equal(emptyNonceRes.votesAdded, 0);

  const zeroAmountRes = awardRewardedVideoCoins(initialSave, 0, generateAdNonce());
  assert.equal(zeroAmountRes.ok, false);
  assert.equal(zeroAmountRes.votesAdded, 0);

  const negativeRes = awardRewardedVideoCoins(initialSave, -50, generateAdNonce());
  assert.equal(negativeRes.ok, false);
});

test('requestStartIoRewardedVideo gracefully reports unavailable when native bridge is absent', () => {
  let statusReported = '';
  let errorMsg = '';
  let successCalled = false;

  requestStartIoRewardedVideo({
    onStatusChange: (status, msg) => {
      statusReported = status;
    },
    onError: (err) => {
      errorMsg = err;
    },
    onSuccess: () => {
      successCalled = true;
    },
  });

  assert.equal(isNativeStartIoBridgeAvailable(), false);
  assert.equal(statusReported, 'unavailable');
  assert.equal(errorMsg, 'Video ad is not available right now. Please try again later.');
  assert.equal(successCalled, false);
});

test('Start.io mock native bridge flow: rewards only after video completion', () => {
  // Simulate native Start.io bridge attached to window
  const mockBridge = {
    isReady: true,
    lastNonceShown: '',
    isAdReady() {
      return true;
    },
    loadRewardedVideo() {},
    showRewardedVideo(nonce: string) {
      this.lastNonceShown = nonce;
      // Simulate native Start.io calling window.onStartIoVideoCompleted
      const g = typeof window !== 'undefined' ? window : (globalThis as unknown as Window);
      if (g && g.onStartIoVideoCompleted) {
        g.onStartIoVideoCompleted(nonce, 100, 'mock_security_token_valid');
      }
    },
    isNativeApp() {
      return true;
    },
  };

  (globalThis as unknown as { StartIoAndroid?: typeof mockBridge }).StartIoAndroid = mockBridge;
  assert.equal(isNativeStartIoBridgeAvailable(), true);

  let statusOut = '';
  let coinsRewarded = 0;
  let receivedNonce = '';

  requestStartIoRewardedVideo({
    onStatusChange: (status) => {
      statusOut = status;
    },
    onSuccess: (amount, nonce) => {
      coinsRewarded = amount;
      receivedNonce = nonce;
    },
    onError: () => {},
  });

  assert.equal(statusOut, 'completed');
  assert.equal(coinsRewarded, 100);
  assert.ok(receivedNonce.startsWith('st_'));
  assert.equal(isNonceConsumed(receivedNonce), true);

  // Clean up global mock
  delete (globalThis as unknown as { StartIoAndroid?: typeof mockBridge }).StartIoAndroid;
  assert.equal(isNativeStartIoBridgeAvailable(), false);
});
