import React from 'react';
import { Sparkles, X } from '../components/icons';
import { useSymmetryStore } from '../state/useSymmetryStore';
import { loadUnityAdsConfig } from './unityAdsConfig';

/**
 * Home-Page-Only Unity Ads Banner Slot.
 * Automatically hidden on Editor views and completely removed when Lifetime Pro (₹499) is active.
 */
export const UnityAdsBanner: React.FC = () => {
  const { billing, setProfileOpen } = useSymmetryStore();
  const [dismissed, setDismissed] = React.useState(false);
  const cfg = loadUnityAdsConfig();

  if (billing.lifetimeActive || !cfg.enabled || dismissed) return null;

  const isLive = Boolean(cfg.gameIdAndroid.trim()) && !cfg.testMode;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[calc(100vw-136px)] max-w-[468px] safe-bottom">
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
                {isLive ? cfg.bannerPlacementId : `${cfg.bannerPlacementId} (Test)`}
              </span>
            </div>
            <div className="text-[11px] font-medium truncate">
              {isLive
                ? `Unity Ads Live · Game ID ${cfg.gameIdAndroid}`
                : 'Remove all ads forever — ₹499 One-Time'}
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
