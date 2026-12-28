package com.iaadeshrai.symmetry;

import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import com.getcapacitor.BridgeActivity;
import com.unity3d.ads.IUnityAdsInitializationListener;
import com.unity3d.ads.IUnityAdsLoadListener;
import com.unity3d.ads.IUnityAdsShowListener;
import com.unity3d.ads.UnityAds;
import com.unity3d.ads.UnityAdsShowOptions;
import com.unity3d.services.banners.BannerErrorInfo;
import com.unity3d.services.banners.BannerView;
import com.unity3d.services.banners.UnityBannerSize;

public class MainActivity extends BridgeActivity {
    private static final String DEFAULT_GAME_ID = "800563114";
    private BannerView unityBannerView;
    private boolean unityInitialized = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView wv = this.bridge.getWebView();
            // Force GPU hardware compositing so CSS backdrop-filter Liquid Glass blur
            // renders smoothly on all Android devices (Xiaomi Pad 5, MIUI/HyperOS, Samsung, Pixel, etc.)
            wv.setLayerType(View.LAYER_TYPE_HARDWARE, null);
            WebSettings settings = wv.getSettings();
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            // Register native Unity Ads bridge for JS layer
            wv.addJavascriptInterface(new UnityAdsBridge(), "SymmetryUnityAds");
        }
        initUnitySdk(DEFAULT_GAME_ID, true);
    }

    private void initUnitySdk(String gameId, boolean testMode) {
        if (gameId == null || gameId.trim().isEmpty()) return;
        UnityAds.initialize(getApplicationContext(), gameId.trim(), testMode, new IUnityAdsInitializationListener() {
            @Override
            public void onInitializationComplete() {
                unityInitialized = true;
            }

            @Override
            public void onInitializationFailed(UnityAds.UnityAdsInitializationError error, String message) {
                unityInitialized = false;
            }
        });
    }

    public class UnityAdsBridge {
        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public boolean isInitialized() {
            return unityInitialized;
        }

        @JavascriptInterface
        public void init(String gameId, boolean testMode) {
            runOnUiThread(() -> initUnitySdk(gameId, testMode));
        }

        @JavascriptInterface
        public void showBanner(String placementId) {
            final String pid = (placementId == null || placementId.isEmpty()) ? "BP_Banner_Android" : placementId;
            runOnUiThread(() -> {
                if (unityBannerView != null) {
                    unityBannerView.setVisibility(View.VISIBLE);
                    return;
                }
                unityBannerView = new BannerView(MainActivity.this, pid, new UnityBannerSize(320, 50));
                unityBannerView.setListener(new BannerView.IListener() {
                    @Override
                    public void onBannerLoaded(BannerView bannerAdView) { }
                    @Override
                    public void onBannerShown(BannerView bannerAdView) { }
                    @Override
                    public void onBannerClick(BannerView bannerAdView) { }
                    @Override
                    public void onBannerFailedToLoad(BannerView bannerAdView, BannerErrorInfo errorInfo) { }
                    @Override
                    public void onBannerLeftApplication(BannerView bannerAdView) { }
                });
                FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                );
                params.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
                params.bottomMargin = 16;
                addContentView(unityBannerView, params);
                unityBannerView.load();
            });
        }

        @JavascriptInterface
        public void hideBanner() {
            runOnUiThread(() -> {
                if (unityBannerView != null) {
                    unityBannerView.setVisibility(View.GONE);
                }
            });
        }

        @JavascriptInterface
        public void showInterstitial(String placementId) {
            final String pid = (placementId == null || placementId.isEmpty()) ? "BP_Interstitial_Android" : placementId;
            runOnUiThread(() -> {
                UnityAds.load(pid, new IUnityAdsLoadListener() {
                    @Override
                    public void onUnityAdsAdLoaded(String loadedId) {
                        UnityAds.show(MainActivity.this, loadedId, new UnityAdsShowOptions(), new IUnityAdsShowListener() {
                            @Override
                            public void onUnityAdsShowFailure(String id, UnityAds.UnityAdsShowError error, String msg) { }
                            @Override
                            public void onUnityAdsShowStart(String id) { }
                            @Override
                            public void onUnityAdsShowClick(String id) { }
                            @Override
                            public void onUnityAdsShowComplete(String id, UnityAds.UnityAdsShowCompletionState state) { }
                        });
                    }

                    @Override
                    public void onUnityAdsFailedToLoad(String id, UnityAds.UnityAdsLoadError error, String msg) { }
                });
            });
        }
    }

    @Override
    public void onDestroy() {
        if (unityBannerView != null) {
            unityBannerView.destroy();
            unityBannerView = null;
        }
        super.onDestroy();
    }
}
