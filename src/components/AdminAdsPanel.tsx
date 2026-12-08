import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  LogIn,
  LogOut,
  MousePointerClick,
  Pause,
  Pencil,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  AD_LIMITS,
  AdCampaign,
  AdCampaignInput,
  AdMediaType,
  AdPlacement,
  checkIsAdminUser,
  deleteAdminAdCampaign,
  saveAdminAdCampaign,
  signInAdminWithGoogle,
  signOutAdmin,
  subscribeAllAdsForAdmin,
  subscribeAuthUser,
  toggleAdminAdActive,
  validateAdCampaignInput,
} from '../game/ads';
import { RealAdView } from './RealAdView';

interface AdminAdsPanelProps {
  onBackToSettings: () => void;
}

function createEmptyForm(): AdCampaignInput {
  return {
    title: '',
    sponsorName: '',
    description: '',
    mediaType: 'image',
    mediaUrl: '',
    targetUrl: '',
    ctaText: 'Visit Sponsor',
    adClient: '',
    adSlot: '',
    rewardVotes: 250,
    durationSec: 5,
    placement: 'vote_store',
    active: true,
  };
}

export const AdminAdsPanel: React.FC<AdminAdsPanelProps> = ({ onBackToSettings }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);

  const [ads, setAds] = useState<AdCampaign[]>([]);
  const [adsLoading, setAdsLoading] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AdCampaignInput>(createEmptyForm);
  const [showPreview, setShowPreview] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeAuthUser((nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!authReady || !user) {
      setIsAdmin(false);
      setCheckingRole(false);
      return;
    }
    setCheckingRole(true);
    void checkIsAdminUser(user).then((allowed) => {
      if (!cancelled) {
        setIsAdmin(allowed);
        setCheckingRole(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const [autoOpenedEmpty, setAutoOpenedEmpty] = useState(false);

  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setAds([]);
      setAutoOpenedEmpty(false);
      return;
    }
    setAdsLoading(true);
    const unsub = subscribeAllAdsForAdmin(
      (list) => {
        setAds(list);
        setAdsLoading(false);
        if (list.length === 0 && !autoOpenedEmpty) {
          setShowForm(true);
          setAutoOpenedEmpty(true);
        }
      },
      (err) => {
        setAdsLoading(false);
        setAuthError(err instanceof Error ? err.message : 'Unable to load campaigns.');
      }
    );
    return unsub;
  }, [authReady, user, isAdmin, autoOpenedEmpty]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const validated = validateAdCampaignInput(form);
    if (validated.ok === false) {
      setFormError(validated.error);
      return;
    }

    setSaving(true);
    try {
      await saveAdminAdCampaign(validated.data, editingId ?? undefined);
      setForm(createEmptyForm());
      setEditingId(null);
      setShowForm(false);
      setShowPreview(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save ad campaign.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (ad: AdCampaign) => {
    setEditingId(ad.id);
    setForm({
      title: ad.title,
      sponsorName: ad.sponsorName,
      description: ad.description,
      mediaType: ad.mediaType,
      mediaUrl: ad.mediaUrl,
      targetUrl: ad.targetUrl,
      ctaText: ad.ctaText,
      adClient: ad.adClient,
      adSlot: ad.adSlot,
      rewardVotes: ad.rewardVotes,
      durationSec: ad.durationSec,
      placement: ad.placement,
      active: ad.active,
    });
    setFormError(null);
    setShowForm(true);
    setShowPreview(false);
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToSettings}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-sky-200 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Settings</span>
        </button>

        {user && (
          <button
            type="button"
            onClick={() => void signOutAdmin()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        )}
      </div>

      {/* Loading / Auth Gate */}
      {!authReady || checkingRole ? (
        <div className="p-6 rounded-2xl bg-[#081226] border border-sky-400/25 text-center text-xs text-sky-200">
          Checking admin access...
        </div>
      ) : !user ? (
        <div className="p-5 rounded-2xl bg-[#081226] border-2 border-sky-400/35 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-amber-300">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-display font-extrabold text-base text-white">
              Admin Real Ads Console
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              Sign in with your verified Google Admin account to publish live image banners,
              video ads, and Google AdSense slots in Vote Store.
            </p>
          </div>
          {authError && (
            <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-400/40 text-xs text-red-200">
              {authError}
            </div>
          )}
          <button
            type="button"
            onClick={() => void handleGoogleLogin()}
            className="btn-glossy-yellow w-full flex items-center justify-center gap-2 py-3 rounded-xl text-slate-950 font-display font-black text-sm cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>
        </div>
      ) : !isAdmin ? (
        <div className="p-5 rounded-2xl bg-[#081226] border border-red-400/40 text-center space-y-2.5">
          <h3 className="font-display font-extrabold text-base text-red-300">
            Admin Access Required
          </h3>
          <p className="text-xs text-slate-300">
            Signed in as <span className="font-bold text-white">{user.email}</span>. Only
            verified admin account <span className="text-amber-300">{ADMIN_EMAIL}</span> can
            manage live ad campaigns.
          </p>
        </div>
      ) : (
        <>
          {/* Verified Admin Status + Add CTA */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-[#081226] border border-emerald-400/40">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-emerald-300">Admin Verified</div>
                <div className="text-[11px] text-slate-300 truncate">{user.email}</div>
              </div>
            </div>

            {!showForm && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(createEmptyForm());
                  setFormError(null);
                  setShowForm(true);
                }}
                className="btn-glossy-green flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white font-extrabold text-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Real Ad</span>
              </button>
            )}
          </div>

          {/* Create / Edit Campaign Form */}
          {showForm && (
            <form
              onSubmit={(e) => void handleSave(e)}
              className="p-4 rounded-2xl bg-[#081226] border border-sky-400/35 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-extrabold text-sm text-amber-300">
                  {editingId ? 'Edit Ad Campaign' : 'New Real Ad Campaign'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowPreview((p) => !p)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 text-[11px] font-bold text-sky-200 cursor-pointer"
                >
                  {showPreview ? 'Hide Preview' : 'Preview Ad'}
                </button>
              </div>

              {showPreview && <RealAdView ad={form} compact />}

              {/* Quick Test Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 mr-1">Quick Fill:</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      title: 'Metro Express Rail Pass',
                      sponsorName: 'Metro Surge Partner',
                      description: 'Sponsor banner ad inside Vote Store.',
                      mediaType: 'image',
                      mediaUrl:
                        'https://images.unsplash.com/photo-1519817914152-22d216bb9170?auto=format&fit=crop&w=900&q=80',
                      targetUrl: 'https://example.com/metro-pass',
                      ctaText: 'Visit Sponsor',
                      adClient: '',
                      adSlot: '',
                      rewardVotes: 300,
                      durationSec: 5,
                      placement: 'vote_store',
                      active: true,
                    })
                  }
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-sky-200 cursor-pointer"
                >
                  Banner Sample
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      title: 'City Express Promo Video',
                      sponsorName: 'City Rail Media',
                      description: 'Watch short sponsor video to unlock bonus VOTE.',
                      mediaType: 'video',
                      mediaUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
                      targetUrl: 'https://example.com/metro-video',
                      ctaText: 'Learn More',
                      adClient: '',
                      adSlot: '',
                      rewardVotes: 400,
                      durationSec: 5,
                      placement: 'both',
                      active: true,
                    })
                  }
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-amber-200 cursor-pointer"
                >
                  Video Sample
                </button>
              </div>

              {/* Media Format Selector */}
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-sky-200">Ad Format</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'image', label: 'Image Banner' },
                      { id: 'video', label: 'Video (MP4)' },
                      { id: 'adsense', label: 'Google AdSense' },
                    ] as { id: AdMediaType; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, mediaType: opt.id }))}
                      className={`py-2 px-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                        form.mediaType === opt.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">
                    Ad Headline
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={AD_LIMITS.titleMax}
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Metro Express Weekend Pass"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">
                    Sponsor Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={AD_LIMITS.sponsorMax}
                    value={form.sponsorName}
                    onChange={(e) => setForm((f) => ({ ...f, sponsorName: e.target.value }))}
                    placeholder="City Rail Partner"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-sky-200 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  required
                  maxLength={AD_LIMITS.descMax}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Watch to claim bonus VOTE and explore partner deals."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
                />
              </div>

              {form.mediaType === 'adsense' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-sky-200 mb-1">
                      AdSense Client ID
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={AD_LIMITS.adClientMax}
                      value={form.adClient}
                      onChange={(e) => setForm((f) => ({ ...f, adClient: e.target.value }))}
                      placeholder="ca-pub-1234567890123456"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-sky-200 mb-1">
                      AdSense Slot ID
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={AD_LIMITS.adSlotMax}
                      value={form.adSlot}
                      onChange={(e) => setForm((f) => ({ ...f, adSlot: e.target.value }))}
                      placeholder="9876543210"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">
                    {form.mediaType === 'video' ? 'Video URL (HTTPS MP4/WebM)' : 'Banner Image URL (HTTPS)'}
                  </label>
                  <input
                    type="url"
                    required
                    maxLength={AD_LIMITS.urlMax}
                    value={form.mediaUrl}
                    onChange={(e) => setForm((f) => ({ ...f, mediaUrl: e.target.value }))}
                    placeholder={
                      form.mediaType === 'video'
                        ? 'https://example.com/ad-clip.mp4'
                        : 'https://example.com/ad-banner.jpg'
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">
                    Destination URL (HTTPS)
                  </label>
                  <input
                    type="url"
                    required
                    maxLength={AD_LIMITS.urlMax}
                    value={form.targetUrl}
                    onChange={(e) => setForm((f) => ({ ...f, targetUrl: e.target.value }))}
                    placeholder="https://example.com/offer"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">
                    CTA Button Label
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={AD_LIMITS.ctaMax}
                    value={form.ctaText}
                    onChange={(e) => setForm((f) => ({ ...f, ctaText: e.target.value }))}
                    placeholder="Visit Sponsor"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">
                    VOTE Reward
                  </label>
                  <input
                    type="number"
                    min={AD_LIMITS.rewardMin}
                    max={AD_LIMITS.rewardMax}
                    value={form.rewardVotes}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, rewardVotes: Number(e.target.value) }))
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">
                    Seconds (3-30)
                  </label>
                  <input
                    type="number"
                    min={AD_LIMITS.durationMin}
                    max={AD_LIMITS.durationMax}
                    value={form.durationSec}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, durationSec: Number(e.target.value) }))
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-sky-200 mb-1">
                    Placement
                  </label>
                  <select
                    value={form.placement}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, placement: e.target.value as AdPlacement }))
                    }
                    className="w-full px-2 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
                  >
                    <option value="vote_store">Vote Store</option>
                    <option value="both">Store + Run Over</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                  className="accent-emerald-400"
                />
                <span>Publish live immediately for players</span>
              </label>

              {formError && (
                <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-400/40 text-xs text-red-200">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    setFormError(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-glossy-yellow disabled:opacity-50 px-5 py-2 rounded-xl text-slate-950 font-extrabold text-xs cursor-pointer"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Ad' : 'Publish Ad'}
                </button>
              </div>
            </form>
          )}

          {/* Campaigns List */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-sky-200">
              Live & Saved Campaigns ({ads.length})
            </div>

            {adsLoading ? (
              <div className="p-4 rounded-2xl bg-[#081226] border border-white/10 text-xs text-slate-300 text-center">
                Loading campaigns...
              </div>
            ) : ads.length === 0 ? (
              <div className="p-4 rounded-2xl bg-[#081226] border border-white/10 text-xs text-slate-300 text-center">
                No campaigns published yet. Tap Create Real Ad above to serve your first live
                banner, video, or Google AdSense ad.
              </div>
            ) : (
              ads.map((ad) => (
                <div
                  key={ad.id}
                  className="p-3.5 rounded-2xl bg-[#081226] border border-sky-400/25 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                            ad.active
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                              : 'bg-slate-800 text-slate-400 border border-white/10'
                          }`}
                        >
                          {ad.active ? 'LIVE' : 'PAUSED'}
                        </span>
                        <span className="text-[10px] font-bold uppercase text-sky-300">
                          {ad.mediaType}
                        </span>
                        <span className="text-[10px] font-mono-num text-amber-300 font-bold">
                          +{ad.rewardVotes} VOTE · {ad.durationSec}s
                        </span>
                      </div>
                      <div className="font-display font-bold text-sm text-white mt-1 truncate">
                        {ad.title}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {ad.sponsorName} · {ad.placement === 'both' ? 'Store + Run Over' : 'Vote Store'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void toggleAdminAdActive(ad)}
                        title={ad.active ? 'Pause campaign' : 'Activate campaign'}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-200 cursor-pointer"
                      >
                        {ad.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(ad)}
                        title="Edit campaign"
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {confirmDeleteId === ad.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            void deleteAdminAdCampaign(ad.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-red-600 text-white text-[11px] font-extrabold cursor-pointer"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ad.id)}
                          title="Delete campaign"
                          className="p-2 rounded-xl bg-slate-800 hover:bg-red-900/50 text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-[11px] font-mono-num text-slate-300 pt-1 border-t border-white/10">
                    <span className="flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5 text-sky-300" />
                      {ad.impressions.toLocaleString()} views
                    </span>
                    <span className="flex items-center gap-1">
                      <MousePointerClick className="w-3.5 h-3.5 text-amber-300" />
                      {ad.clicks.toLocaleString()} clicks
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
};
