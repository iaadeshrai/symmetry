export interface UnityAdsConfig {
  enabled: boolean;
  testMode: boolean;
  gameIdAndroid: string;
  bannerPlacementId: string;
  interstitialPlacementId: string;
  interstitialIntervalMs: number; // default: 30 minutes
}

export interface NativeUnityAdsBridge {
  isAvailable: () => boolean;
  isInitialized?: () => boolean;
  init?: (gameId: string, testMode: boolean) => void;
  showBanner: (placementId: string) => void;
  hideBanner: () => void;
  showInterstitial: (placementId: string) => void;
}

declare global {
  interface Window {
    SymmetryUnityAds?: NativeUnityAdsBridge;
  }
}

const KEY = 'symmetry-unity-ads-v2';

export const DEFAULT_UNITY_ADS_CONFIG: UnityAdsConfig = {
  enabled: true,
  testMode: true, // Switch OFF in Settings once Google Play Store ID is linked on cloud.unity.com
  gameIdAndroid: '800563114',
  bannerPlacementId: 'BP_Banner_Android',
  interstitialPlacementId: 'BP_Interstitial_Android',
  interstitialIntervalMs: 30 * 60 * 1000, // 30 minutes
};

export function loadUnityAdsConfig(): UnityAdsConfig {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      return {
        ...DEFAULT_UNITY_ADS_CONFIG,
        ...(JSON.parse(raw) as Partial<UnityAdsConfig>),
      };
    }
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_UNITY_ADS_CONFIG };
}

export function saveUnityAdsConfig(cfg: UnityAdsConfig): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(cfg));
  } catch {
    /* ignore */
  }
  try {
    if (window.SymmetryUnityAds?.init && cfg.gameIdAndroid.trim()) {
      window.SymmetryUnityAds.init(cfg.gameIdAndroid.trim(), cfg.testMode);
    }
  } catch {
    /* ignore */
  }
}

export const LAST_INTERSTITIAL_KEY = 'symmetry-unity-last-ad-ts';
