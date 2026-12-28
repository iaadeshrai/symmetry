export interface UnityAdsConfig {
  enabled: boolean;
  testMode: boolean;
  gameIdAndroid: string;
  bannerPlacementId: string;
  interstitialPlacementId: string;
  interstitialIntervalMs: number; // default: 30 minutes
}

const KEY = 'symmetry-unity-ads-v1';

export const DEFAULT_UNITY_ADS_CONFIG: UnityAdsConfig = {
  enabled: true,
  testMode: true,
  gameIdAndroid: '', // Set your real Unity Cloud Dashboard Android Game ID here
  bannerPlacementId: 'Banner_Android',
  interstitialPlacementId: 'Interstitial_Android',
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
}

export const LAST_INTERSTITIAL_KEY = 'symmetry-unity-last-ad-ts';
