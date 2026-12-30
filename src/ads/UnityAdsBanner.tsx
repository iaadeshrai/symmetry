import React, { useEffect, useState } from 'react';
import { Sparkles, X } from '../components/icons';
import { useSymmetryStore } from '../state/useSymmetryStore';
import { loadUnityAdsConfig } from './unityAdsConfig';

/**
 * Home-Page-Only Unity Ads Banner Slot.
 * Uses real native com.unity3d.ads.BannerView on Android (Game ID 800563114, BP_Banner_Android),
 * and shows a clean Liquid Glass preview strip on Web browsers.
 * Automatically hidden on Editor views and completely removed when Lifetime Pro (₹499) is active.
 */
export const UnityAdsBanner: React.FC = () => {
  const { billing, setProfileOpen } = useSymmetryStore();
  const [dismissed, setDismissed] = useState(false);
  const cfg = loadUnityAdsConfig();
  const hasNative = typeof window !== 'undefined' && Boolean(window.SymmetryUnityAds?.isAvailable?.());

  useEffect(() => {
    if (!hasNative) return;
    if (billing.lifetimeActive || !cfg.enabled || dismissed) {
      window.SymmetryUnityAds?.hideBanner();
      return;
    }
    window.SymmetryUnityAds?.showBanner(cfg.bannerPlacementId);
    return () => {
      window.SymmetryUnityAds?.hideBanner();
    };
  }, [hasNative, billing.lifetimeActive, cfg.enabled, cfg.bannerPlacementId, dismissed]);

  // On Android native SDK renders its own real BannerView at the bottom; avoid double banner overlay
  if (hasNative || billing.lifetimeActive || !cfg.enabled || dismissed) return null;

  const isLive = Boolean(cfg.gameIdAndroid.trim()) && !cfg.testMode;

  return (
    <div className="fixed bottom-4 max-sm:bottom-[68px] left-1/2 -translate-x-1/2 z-20 w-[calc(100vw-32px)] sm:w-[calc(100vw-136px)] max-w-[468px] safe-bottom">
      <div className="sym-dock rounded-2xl px-3 h-[54px] flex items-center justify-between gap-2.5 overflow-hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#58EEFF]/15 text-[#58EEFF] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/15 opacity-75">
                Ad · Unity
              </span>
              <span className="text-[9px] font-mono opacity-60 truncate">
                {isLive ? cfg.bannerPlacementId : `${cfg.bannerPlacementId} (${cfg.gameIdAndroid})`}
              </span>
            </div>
            <div className="text-[11px] font-medium truncate">
              Remove all ads forever — ₹499 One-Time
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setProfileOpen(true)}
            className="h-7 px-2.5 rounded-full bg-[#58EEFF] text-white text-[10px] font-medium whitespace-nowrap active:scale-95 transition"
          >
            ₹499 Pro
          </button>
          <button
            onClick={() => setDismissed(true)}
            title="Hide banner for this session"
            className="w-6 h-6 rounded-full hover:bg-black/15 flex items-center justify-center opacity-70 hover:opacity-100 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
