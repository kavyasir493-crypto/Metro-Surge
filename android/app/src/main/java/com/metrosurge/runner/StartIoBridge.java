package com.metrosurge.runner;

import android.webkit.JavascriptInterface;

/**
 * JavaScript Interface Bridge between web application and native Start.io Android SDK.
 * Injected into WebView under window.StartIoAndroid
 */
public class StartIoBridge {

    public interface BridgeListener {
        boolean isAdReady();
        void loadRewardedVideo();
        void showRewardedVideo(String requestNonce);
        boolean isNativeApp();
    }

    private final BridgeListener listener;

    public StartIoBridge(BridgeListener listener) {
        this.listener = listener;
    }

    @JavascriptInterface
    public boolean isAdReady() {
        return listener != null && listener.isAdReady();
    }

    @JavascriptInterface
    public void loadRewardedVideo() {
        if (listener != null) {
            listener.loadRewardedVideo();
        }
    }

    @JavascriptInterface
    public void showRewardedVideo(String requestNonce) {
        if (listener != null) {
            listener.showRewardedVideo(requestNonce);
        }
    }

    @JavascriptInterface
    public boolean isNativeApp() {
        return true;
    }
}
