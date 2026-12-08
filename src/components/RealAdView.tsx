import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Image as ImageIcon, Tv, Video } from 'lucide-react';
import {
  ADSENSE_CLIENT_REGEX,
  ADSENSE_SLOT_REGEX,
  AdCampaign,
  isSafeHttpUrl,
} from '../game/adValidation';

type AdPreviewFields = Pick<
  AdCampaign,
  | 'title'
  | 'sponsorName'
  | 'description'
  | 'mediaType'
  | 'mediaUrl'
  | 'targetUrl'
  | 'ctaText'
  | 'adClient'
  | 'adSlot'
  | 'rewardVotes'
>;

interface RealAdViewProps {
  ad: AdPreviewFields;
  onSponsorClick?: () => void;
  compact?: boolean;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export const RealAdView: React.FC<RealAdViewProps> = ({
  ad,
  onSponsorClick,
  compact = false,
}) => {
  const [mediaBroken, setMediaBroken] = useState(false);
  const insRef = useRef<HTMLModElement | null>(null);

  const safeTargetUrl = isSafeHttpUrl(ad.targetUrl) ? ad.targetUrl.trim() : null;
  const safeMediaUrl = isSafeHttpUrl(ad.mediaUrl) ? ad.mediaUrl.trim() : null;
  const validAdSense =
    ad.mediaType === 'adsense' &&
    ADSENSE_CLIENT_REGEX.test(ad.adClient.trim()) &&
    ADSENSE_SLOT_REGEX.test(ad.adSlot.trim());

  useEffect(() => {
    setMediaBroken(false);
  }, [ad.mediaType, ad.mediaUrl]);

  useEffect(() => {
    if (!validAdSense) return;
    const client = ad.adClient.trim();
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[data-adsense-client="${client}"]`
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        client
      )}`;
      script.crossOrigin = 'anonymous';
      script.dataset.adsenseClient = client;
      document.head.appendChild(script);
    }

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      // AdSense script may be blocked in offline or preview sandboxes
    }
  }, [validAdSense, ad.adClient, ad.adSlot]);

  return (
    <div className="rounded-2xl bg-[#040a18] border border-sky-400/35 p-3 space-y-2.5 text-left">
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
        <span className="text-sky-200 uppercase tracking-wider truncate">
          SPONSORED · {ad.sponsorName || 'METRO PARTNER'}
        </span>
        <span className="font-mono-num text-amber-300 whitespace-nowrap">
          +{ad.rewardVotes.toLocaleString()} VOTE
        </span>
      </div>

      {/* Real Creative Surface */}
      {ad.mediaType === 'image' && (
        <div
          className={`w-full ${compact ? 'h-28' : 'h-36 sm:h-44'} rounded-xl overflow-hidden bg-slate-900 border border-white/10 flex items-center justify-center`}
        >
          {safeMediaUrl && !mediaBroken ? (
            <img
              src={safeMediaUrl}
              alt={ad.title}
              className="w-full h-full object-cover"
              onError={() => setMediaBroken(true)}
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-slate-400 text-xs px-3 text-center">
              <ImageIcon className="w-6 h-6 text-sky-400" />
              <span>{ad.sponsorName || 'Banner Preview'}</span>
            </div>
          )}
        </div>
      )}

      {ad.mediaType === 'video' && (
        <div
          className={`w-full ${compact ? 'h-28' : 'h-36 sm:h-44'} rounded-xl overflow-hidden bg-black border border-white/10 flex items-center justify-center`}
        >
          {safeMediaUrl && !mediaBroken ? (
            <video
              src={safeMediaUrl}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover"
              onError={() => setMediaBroken(true)}
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-slate-400 text-xs px-3 text-center">
              <Video className="w-6 h-6 text-amber-400" />
              <span>Video Ad Stream</span>
            </div>
          )}
        </div>
      )}

      {ad.mediaType === 'adsense' && (
        <div className="w-full min-h-[100px] rounded-xl bg-slate-900/90 border border-sky-400/25 p-2 flex flex-col items-center justify-center overflow-hidden">
          {validAdSense ? (
            <>
              <ins
                ref={insRef}
                className="adsbygoogle w-full block"
                style={{ display: 'block', minHeight: '90px' }}
                data-ad-client={ad.adClient.trim()}
                data-ad-slot={ad.adSlot.trim()}
                data-ad-format="auto"
                data-full-width-responsive="true"
              />
              <div className="text-[10px] text-slate-400 mt-1">
                Google AdSense · Slot {ad.adSlot.trim()}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 text-xs text-slate-400 py-4">
              <Tv className="w-5 h-5 text-sky-400" />
              <span>Enter valid ca-pub ID & numeric Slot ID</span>
            </div>
          )}
        </div>
      )}

      {/* Headline + Sponsor CTA Link */}
      <div className="flex items-center justify-between gap-2.5 pt-0.5">
        <div className="min-w-0">
          <div className="font-display font-bold text-xs sm:text-sm text-white truncate">
            {ad.title || 'Sponsored Campaign'}
          </div>
          <div className="text-[11px] text-slate-300 line-clamp-2">
            {ad.description || 'Tap below to visit our official sponsor.'}
          </div>
        </div>

        {safeTargetUrl && (
          <a
            href={safeTargetUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onSponsorClick}
            className="btn-glossy-blue inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-white font-extrabold text-xs whitespace-nowrap shrink-0"
          >
            <span>{ad.ctaText || 'Visit'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
};
