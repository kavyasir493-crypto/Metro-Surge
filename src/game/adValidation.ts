export type AdMediaType = 'image' | 'video' | 'adsense';
export type AdPlacement = 'vote_store' | 'both';

export const ADMIN_EMAIL = 'arvindtomar201185@gmail.com';

// Verbatim constants synchronized with firebase-blueprint.json & firestore.rules
export const AD_LIMITS = {
  titleMin: 2,
  titleMax: 80,
  sponsorMin: 2,
  sponsorMax: 60,
  descMin: 4,
  descMax: 180,
  urlMin: 10,
  urlMax: 500,
  ctaMin: 2,
  ctaMax: 30,
  adClientMax: 40,
  adSlotMax: 30,
  rewardMin: 50,
  rewardMax: 5000,
  durationMin: 3,
  durationMax: 30,
} as const;

export const HTTP_URL_REGEX = /^https?:\/\/.+$/;
export const ADSENSE_CLIENT_REGEX = /^ca-pub-[0-9]{10,20}$/;
export const ADSENSE_SLOT_REGEX = /^[0-9]{6,16}$/;
export const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{3,128}$/;

export interface AdCampaign {
  id: string;
  title: string;
  sponsorName: string;
  description: string;
  mediaType: AdMediaType;
  mediaUrl: string;
  targetUrl: string;
  ctaText: string;
  adClient: string;
  adSlot: string;
  rewardVotes: number;
  durationSec: number;
  placement: AdPlacement;
  active: boolean;
  impressions: number;
  clicks: number;
  createdBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AdCampaignInput {
  title: string;
  sponsorName: string;
  description: string;
  mediaType: AdMediaType;
  mediaUrl: string;
  targetUrl: string;
  ctaText: string;
  adClient: string;
  adSlot: string;
  rewardVotes: number;
  durationSec: number;
  placement: AdPlacement;
  active: boolean;
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (
    trimmed.length < AD_LIMITS.urlMin ||
    trimmed.length > AD_LIMITS.urlMax ||
    !HTTP_URL_REGEX.test(trimmed)
  ) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeAdInput(input: AdCampaignInput): AdCampaignInput {
  const mediaType: AdMediaType =
    input.mediaType === 'video' || input.mediaType === 'adsense'
      ? input.mediaType
      : 'image';
  const placement: AdPlacement =
    input.placement === 'both' ? 'both' : 'vote_store';
  const rewardVotes = Math.round(
    Math.min(AD_LIMITS.rewardMax, Math.max(AD_LIMITS.rewardMin, Number(input.rewardVotes) || 250))
  );
  const durationSec = Math.round(
    Math.min(AD_LIMITS.durationMax, Math.max(AD_LIMITS.durationMin, Number(input.durationSec) || 5))
  );

  return {
    title: input.title.trim().slice(0, AD_LIMITS.titleMax),
    sponsorName: input.sponsorName.trim().slice(0, AD_LIMITS.sponsorMax),
    description: input.description.trim().slice(0, AD_LIMITS.descMax),
    mediaType,
    mediaUrl: mediaType === 'adsense' ? '' : input.mediaUrl.trim().slice(0, AD_LIMITS.urlMax),
    targetUrl: input.targetUrl.trim().slice(0, AD_LIMITS.urlMax),
    ctaText: input.ctaText.trim().slice(0, AD_LIMITS.ctaMax),
    adClient: mediaType === 'adsense' ? input.adClient.trim().slice(0, AD_LIMITS.adClientMax) : '',
    adSlot: mediaType === 'adsense' ? input.adSlot.trim().slice(0, AD_LIMITS.adSlotMax) : '',
    rewardVotes,
    durationSec,
    placement,
    active: Boolean(input.active),
  };
}

export function validateAdCampaignInput(
  raw: AdCampaignInput
): { ok: true; data: AdCampaignInput } | { ok: false; error: string } {
  const clean = sanitizeAdInput(raw);

  if (clean.title.length < AD_LIMITS.titleMin) {
    return { ok: false, error: 'Ad headline must be at least 2 characters.' };
  }
  if (clean.sponsorName.length < AD_LIMITS.sponsorMin) {
    return { ok: false, error: 'Sponsor name must be at least 2 characters.' };
  }
  if (clean.description.length < AD_LIMITS.descMin) {
    return { ok: false, error: 'Ad description must be at least 4 characters.' };
  }
  if (!isSafeHttpUrl(clean.targetUrl)) {
    return {
      ok: false,
      error: 'Destination link must be a valid https:// or http:// URL.',
    };
  }
  if (clean.ctaText.length < AD_LIMITS.ctaMin) {
    return { ok: false, error: 'Button CTA label must be at least 2 characters.' };
  }

  if (clean.mediaType === 'adsense') {
    if (!ADSENSE_CLIENT_REGEX.test(clean.adClient)) {
      return {
        ok: false,
        error: 'AdSense Publisher ID must match ca-pub-XXXXXXXXXXXXXXXX.',
      };
    }
    if (!ADSENSE_SLOT_REGEX.test(clean.adSlot)) {
      return {
        ok: false,
        error: 'AdSense Slot ID must be 6 to 16 digits.',
      };
    }
  } else if (!isSafeHttpUrl(clean.mediaUrl)) {
    return {
      ok: false,
      error:
        clean.mediaType === 'video'
          ? 'Video URL must be a valid https:// or http:// MP4/WebM link.'
          : 'Banner image URL must be a valid https:// or http:// link.',
    };
  }

  return { ok: true, data: clean };
}

export function createAdDocId(nowMs: number = Date.now(), randomHex?: string): string {
  const rand =
    randomHex ??
    Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, '0');
  const candidate = `ad_${nowMs}_${rand}`;
  return SAFE_ID_REGEX.test(candidate) ? candidate : `ad_${nowMs}`;
}
