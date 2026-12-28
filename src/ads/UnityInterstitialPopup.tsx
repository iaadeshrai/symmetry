import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X } from '../components/icons';
import { useSymmetryStore } from '../state/useSymmetryStore';
import { LAST_INTERSTITIAL_KEY, loadUnityAdsConfig } from './unityAdsConfig';

/**
 * Global Unity Ads Interstitial Pop-Up Manager.
 * Shows 1 pop-up ad every 30 minutes (30 * 60 * 1000 ms) while using the app.
 * Automatically disabled when Lifetime Pro (₹499) is active.
 */
export const UnityInterstitialPopup: React.FC = () => {
  const { billing, setProfileOpen, view } = useSymmetryStore();
  const [open, setOpen] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const shownThisLaunchRef = React.useRef(false);

  const triggerAd = () => {
    const cfg = loadUnityAdsConfig();
    if (!cfg.enabled || billing.lifetimeActive) return;
    try {
      localStorage.setItem(LAST_INTERSTITIAL_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    // Use real native Unity Ads SDK on Android APK when available
    if (typeof window !== 'undefined' && window.SymmetryUnityAds?.isAvailable?.()) {
      window.SymmetryUnityAds.showInterstitial(cfg.interstitialPlacementId);
      return;
    }
    setCountdown(5);
    setOpen(true);
  };

  // First time on Home Screen: show pop-up shortly after launch (once per fresh session)
  useEffect(() => {
    if (billing.lifetimeActive || view !== 'home' || shownThisLaunchRef.current) return;
    const cfg = loadUnityAdsConfig();
    if (!cfg.enabled) return;
    shownThisLaunchRef.current = true;
    const t = window.setTimeout(() => {
      triggerAd();
    }, 1500);
    return () => window.clearTimeout(t);
  }, [billing.lifetimeActive, view]);

  // Recurring every 30 minutes anywhere inside the app (Home or Editor)
  useEffect(() => {
    if (billing.lifetimeActive) {
      setOpen(false);
      return;
    }

    const checkSchedule = () => {
      const cfg = loadUnityAdsConfig();
      if (!cfg.enabled) return;
      let lastTs = 0;
      try {
        lastTs = Number(localStorage.getItem(LAST_INTERSTITIAL_KEY) || 0);
      } catch {
        lastTs = 0;
      }
      if (!lastTs) return;
      if (Date.now() - lastTs >= cfg.interstitialIntervalMs) {
        triggerAd();
      }
    };

    const timer = window.setInterval(checkSchedule, 30_000);
    const onPreview = () => triggerAd();
    window.addEventListener('sym-preview-unity-ad', onPreview);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('sym-preview-unity-ad', onPreview);
    };
  }, [billing.lifetimeActive]);

  useEffect(() => {
    if (!open || countdown <= 0) return;
    const t = window.setTimeout(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [open, countdown]);

  const cfg = loadUnityAdsConfig();
  const isLive = Boolean(cfg.gameIdAndroid.trim()) && !cfg.testMode;

  return (
    <AnimatePresence>
      {open && !billing.lifetimeActive && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="sym-panel w-full max-w-sm rounded-[28px] p-5 space-y-4 text-center"
          >
            <div className="flex items-center justify-between text-[10px]">
              <span className="px-2 py-0.5 rounded-full bg-black/15 font-mono uppercase opacity-80">
                Unity Ads · {cfg.interstitialPlacementId}
              </span>
              {countdown > 0 ? (
                <span className="font-mono opacity-75">Close in {countdown}s</span>
              ) : (
                <button
                  onClick={() => setOpen(false)}
                  className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
                  title="Close Ad"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="sym-subcard rounded-2xl p-6 space-y-2.5">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#58EEFF] text-white flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold">
                {isLive ? 'Sponsored Ad' : 'Unity Ads Test Interstitial'}
              </h3>
              <p className="text-[11px] text-[#8b95a5] leading-relaxed">
                {isLive
                  ? `Showing every 30 minutes · Game ID ${cfg.gameIdAndroid}`
                  : 'Scheduled 1× every 30 minutes. Add your Unity Cloud Android Game ID in Settings for live native ads.'}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  setOpen(false);
                  setProfileOpen(true);
                }}
                className="w-full h-9 rounded-full bg-[#58EEFF] text-white text-xs font-medium active:scale-95 transition"
              >
                Remove All Ads Forever · ₹499 One-Time
              </button>
              {countdown <= 0 && (
                <button
                  onClick={() => setOpen(false)}
                  className="w-full h-8 rounded-full bg-white/[0.10] hover:bg-white/[0.20] text-[11px] transition"
                >
                  Continue to Symmetry
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
