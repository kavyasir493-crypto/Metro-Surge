package com.metrosurge.runner;

import android.annotation.SuppressLint;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ProgressBar;

import androidx.appcompat.app.AppCompatActivity;

import com.startapp.sdk.ads.video.VideoListener;
import com.startapp.sdk.adsbase.Ad;
import com.startapp.sdk.adsbase.StartAppAd;
import com.startapp.sdk.adsbase.StartAppSDK;
import com.startapp.sdk.adsbase.adlisteners.AdDisplayListener;
import com.startapp.sdk.adsbase.adlisteners.AdEventListener;

import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Set;

/**
 * Native Android Activity wrapping the web game inside an optimized WebView,
 * integrating ONLY the official Start.io Rewarded Video Ad SDK.
 */
public class MainActivity extends AppCompatActivity implements StartIoBridge.BridgeListener {

    private static final String TAG = "StartIoRewardedVideo";
    private static final int REWARD_COINS_AMOUNT = 100;
    private static final String SECRET_SALT = "MetroSurge_StartIo_Security_Salt_2026";

    private WebView webView;
    private ProgressBar loadingSpinner;

    private StartAppAd rewardedVideoAd;
    private boolean isAdLoading = false;
    private boolean isVideoCompleted = false;
    private String currentRequestNonce = null;

    // Track processed transaction nonces in native memory to prevent duplicate rewards
    private final Set<String> processedNonces = new HashSet<>();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Keep screen awake and full-screen immersive for gaming
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemUI();

        setContentView(R.layout.activity_main);

        webView = findViewById(R.id.game_webview);
        loadingSpinner = findViewById(R.id.loading_spinner);

        // 1. Setup WebView and JavaScript bridge
        setupWebView();

        // 2. Initialize Start.io SDK (pre-loads first Rewarded Video once init callback fires)
        initStartIoSdk();
    }

    /**
     * Initializes the official Start.io Android SDK v5.1.0.
     * Enforces ONLY Rewarded Video Ads by explicitly disabling Return ads and Splash ads.
     */
    private void initStartIoSdk() {
        String appId = getString(R.string.startio_app_id);
        Log.i(TAG, "Initializing Start.io SDK with App ID: " + appId);

        // Disable Splash Ads (Rewarded Video ONLY)
        StartAppAd.disableSplash();

        // Instantiate Rewarded Video ad
        rewardedVideoAd = new StartAppAd(this);

        // Register Video Completion Listener - CRITICAL FOR REWARD VERIFICATION
        rewardedVideoAd.setVideoListener(new VideoListener() {
            @Override
            public void onVideoCompleted() {
                Log.i(TAG, "Official Start.io onVideoCompleted callback received. User completed 100% of video!");
                isVideoCompleted = true;
            }
        });

        // Ensure real production ads only (no test ads)
        StartAppSDK.setTestAdsEnabled(false);

        // Modern Start.io SDK 5.x initialization with callback
        StartAppSDK.initParams(this, appId)
                .setReturnAdsEnabled(false)
                .setCallback(() -> {
                    Log.i(TAG, "Start.io SDK initialization complete. Pre-loading Rewarded Video...");
                    loadRewardedVideo();
                })
                .init();
    }

    /**
     * Configures the WebView for high-performance 3D WebGL rendering,
     * local storage persistence, and native JavaScript bridge.
     */
    @SuppressLint({"SetJavaScriptEnabled"})
    private void setupWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        // Hardware acceleration
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);

        // Inject the secure JavaScript Interface bridge
        webView.addJavascriptInterface(new StartIoBridge(this), "StartIoAndroid");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                loadingSpinner.setVisibility(View.VISIBLE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                loadingSpinner.setVisibility(View.GONE);
                Log.i(TAG, "Game website loaded successfully: " + url);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                Log.w(TAG, "WebView error loading page: " + error.toString());
            }
        });

        webView.setWebChromeClient(new WebChromeClient());

        // Load the game URL
        String gameUrl = getString(R.string.game_url);
        webView.loadUrl(gameUrl);
    }

    // =========================================================================
    // Start.io Rewarded Video Ad Implementation (BridgeListener)
    // =========================================================================

    @Override
    public boolean isAdReady() {
        return rewardedVideoAd != null && rewardedVideoAd.isReady();
    }

    @Override
    public void loadRewardedVideo() {
        if (isAdLoading || (rewardedVideoAd != null && rewardedVideoAd.isReady())) {
            return;
        }

        isAdLoading = true;
        Log.i(TAG, "Loading Start.io Rewarded Video ad...");

        rewardedVideoAd.loadAd(StartAppAd.AdMode.REWARDED_VIDEO, new AdEventListener() {
            @Override
            public void onReceiveAd(Ad ad) {
                isAdLoading = false;
                Log.i(TAG, "Start.io Rewarded Video loaded successfully and ready to display.");
            }

            @Override
            public void onFailedToReceiveAd(Ad ad) {
                isAdLoading = false;
                String errorMsg = (ad != null && ad.getErrorMessage() != null)
                        ? ad.getErrorMessage()
                        : "Video ad is not available right now. Please try again later.";
                Log.w(TAG, "Failed to load Start.io Rewarded Video: " + errorMsg);

                if (currentRequestNonce != null) {
                    notifyWebVideoFailed(currentRequestNonce, "Video ad is not available right now. Please try again later.");
                    currentRequestNonce = null;
                }
            }
        });
    }

    @Override
    public void showRewardedVideo(final String requestNonce) {
        mainHandler.post(() -> {
            Log.i(TAG, "showRewardedVideo requested with nonce: " + requestNonce);

            if (requestNonce == null || requestNonce.trim().isEmpty()) {
                notifyWebVideoFailed(requestNonce, "Invalid request session.");
                return;
            }

            // Check if nonce was already consumed (replay prevention)
            if (processedNonces.contains(requestNonce)) {
                notifyWebVideoFailed(requestNonce, "Reward already claimed for this video session.");
                return;
            }

            currentRequestNonce = requestNonce;
            isVideoCompleted = false;

            // If ad is ready, display immediately
            if (rewardedVideoAd != null && rewardedVideoAd.isReady()) {
                displayLoadedAd(requestNonce);
            } else {
                // Otherwise trigger loading and show when ready
                isAdLoading = true;
                rewardedVideoAd.loadAd(StartAppAd.AdMode.REWARDED_VIDEO, new AdEventListener() {
                    @Override
                    public void onReceiveAd(Ad ad) {
                        isAdLoading = false;
                        displayLoadedAd(requestNonce);
                    }

                    @Override
                    public void onFailedToReceiveAd(Ad ad) {
                        isAdLoading = false;
                        String err = (ad != null && ad.getErrorMessage() != null) ? ad.getErrorMessage() : "Unknown error";
                        Log.w(TAG, "Rewarded video failed to load during showRewardedVideo: " + err);
                        notifyWebVideoFailed(requestNonce, "Video ad is not available right now. Please try again later.");
                        currentRequestNonce = null;
                    }
                });
            }
        });
    }

    /**
     * Displays the loaded Start.io Rewarded Video and hooks into the official display listener.
     */
    private void displayLoadedAd(final String requestNonce) {
        rewardedVideoAd.showAd(new AdDisplayListener() {
            @Override
            public void adHidden(Ad ad) {
                Log.i(TAG, "Start.io adHidden callback. Completed status: " + isVideoCompleted);

                // Re-enable immersive mode after ad closes
                hideSystemUI();

                // GIVE REWARD ONLY IF VIDEO WAS COMPLETED 100%
                if (isVideoCompleted) {
                    if (!processedNonces.contains(requestNonce)) {
                        processedNonces.add(requestNonce);
                        String securityToken = generateSecurityToken(requestNonce, REWARD_COINS_AMOUNT);
                        notifyWebRewardCompleted(requestNonce, REWARD_COINS_AMOUNT, securityToken);
                    } else {
                        Log.w(TAG, "Attempted duplicate reward for nonce: " + requestNonce);
                    }
                } else {
                    // User skipped or closed early without completion
                    notifyWebVideoClosed(requestNonce, false);
                }

                currentRequestNonce = null;
                isVideoCompleted = false;

                // Pre-load the next rewarded video for seamless user experience
                loadRewardedVideo();
            }

            @Override
            public void adDisplayed(Ad ad) {
                Log.i(TAG, "Start.io Rewarded Video displayed on screen.");
            }

            @Override
            public void adClicked(Ad ad) {
                Log.i(TAG, "Start.io adClicked callback.");
            }

            @Override
            public void adNotDisplayed(Ad ad) {
                Log.w(TAG, "Start.io adNotDisplayed callback.");
                notifyWebVideoFailed(requestNonce, "Video ad is not available right now. Please try again later.");
                currentRequestNonce = null;
                loadRewardedVideo();
            }
        });
    }

    // =========================================================================
    // JavaScript Callbacks into Web Game
    // =========================================================================

    private void notifyWebRewardCompleted(final String nonce, final int amount, final String token) {
        mainHandler.post(() -> {
            String script = String.format(
                    "if (window.onStartIoVideoCompleted) { window.onStartIoVideoCompleted('%s', %d, '%s'); }",
                    escapeJsString(nonce), amount, escapeJsString(token)
            );
            webView.evaluateJavascript(script, null);
        });
    }

    private void notifyWebVideoFailed(final String nonce, final String errorMsg) {
        mainHandler.post(() -> {
            String script = String.format(
                    "if (window.onStartIoVideoFailed) { window.onStartIoVideoFailed('%s', '%s'); }",
                    escapeJsString(nonce), escapeJsString(errorMsg)
            );
            webView.evaluateJavascript(script, null);
        });
    }

    private void notifyWebVideoClosed(final String nonce, final boolean completed) {
        mainHandler.post(() -> {
            String script = String.format(
                    "if (window.onStartIoVideoClosed) { window.onStartIoVideoClosed('%s', %b); }",
                    escapeJsString(nonce), completed
            );
            webView.evaluateJavascript(script, null);
        });
    }

    /**
     * Generates a cryptographic SHA-256 token verifying that native code authorized the reward.
     */
    private String generateSecurityToken(String nonce, int amount) {
        try {
            String raw = nonce + ":" + amount + ":" + SECRET_SALT;
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(raw.getBytes("UTF-8"));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (Exception e) {
            return "st_verified_" + System.currentTimeMillis();
        }
    }

    private String escapeJsString(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\")
                .replace("'", "\\'")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "");
    }

    private void hideSystemUI() {
        View decorView = getWindow().getDecorView();
        decorView.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
        );
    }

    @Override
    public boolean isNativeApp() {
        return true;
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemUI();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) webView.onPause();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
