# Start.io Rewarded Video Ads - Android Studio WebView Project

This is the official native Android Studio project wrapping your **Rail Rush — City Express Runner** browser game in a hardware-accelerated WebView with **ONLY Start.io Rewarded Video Ads**.

---

## 1. AppCreator24 Compatibility Evaluation

### **Question: Can AppCreator24 support direct Start.io Rewarded Video integration?**
### **Answer: NO.**

### **Technical Rationale:**
1. **No Rewarded Video Support for Start.io in AppCreator24**: AppCreator24's web dashboard only provides preset integrations for Start.io **Banner** and **Interstitial** ads. It does *not* support Start.io Rewarded Video ads.
2. **Closed Proprietary Server-Side Build**: AppCreator24 does not provide access to the Android Gradle build script or Java/Kotlin source files. You cannot add custom SDK dependencies such as `com.startapp:inapp-sdk:5.1.0`.
3. **No JavaScript-to-Native Bridge**: AppCreator24's WebView does not expose a custom `@JavascriptInterface` (e.g. `window.StartIoAndroid`) to invoke native rewarded videos from in-game JavaScript buttons or send verified completion callbacks back to the game engine to award coins.
4. **Conclusion**: Wrapping the game with this provided native Android Studio project is the **only legitimate, policy-compliant, and secure way** to implement real Start.io Rewarded Video ads with in-game currency rewards.

---

## 2. Project Specifications

- **Ad Network**: Start.io (formerly StartApp)
- **Ad Format**: **Rewarded Video ONLY** (Banner ads, Splash ads, and Return ads are explicitly disabled).
- **Start.io SDK Version**: `com.startapp:inapp-sdk:5.1.0`
- **Gradle Version**: 8.2.2 / compileSdk 34 / minSdk 21 / targetSdk 34
- **Reward**: 100 Coins / Votes per completed video
- **Security**: Nonce-based replay attack protection, duplicate reward prevention, native completion validation (`VideoListener.onVideoCompleted()`).

---

## 3. How to Configure Your Start.io App ID

1. Open `android/app/src/main/res/values/strings.xml`:
   ```xml
   <resources>
       <string name="app_name">Rail Rush — City Express Runner</string>
       
       <!-- REPLACE WITH YOUR ACTUAL START.IO APP ID -->
       <string name="startio_app_id">YOUR_STARTIO_APP_ID</string>
       
       <!-- YOUR GAME WEBSITE URL -->
       <string name="game_url">https://ais-pre-khouenu4gdvmeidfkumrnm-968248509324.asia-northeast1.run.app</string>
   </resources>
   ```
2. Replace `YOUR_STARTIO_APP_ID` with your numeric Start.io Application ID from your Start.io Developer Portal.
3. Replace `game_url` with your production game URL (or keep the AI Studio deployment URL).

---

## 4. How to Build the APK in Android Studio

1. **Open Project**:
   - Launch **Android Studio**.
   - Select **File > Open** and choose the `/android` folder from this project.
   - Wait for Gradle sync to complete (it will automatically download `com.startapp:inapp-sdk:5.1.0`).

2. **Build Debug APK** (for instant testing on connected device or emulator):
   - In Android Studio menu, click **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
   - Once completed, click the pop-up notification **"locate"** to find `app-debug.apk`.
   - Alternatively, run from terminal:
     ```bash
     ./gradlew assembleDebug
     ```
   - APK location: `app/build/outputs/apk/debug/app-debug.apk`.

3. **Build Signed Release APK** (for publishing):
   - In Android Studio menu, click **Build > Generate Signed Bundle / APK...**.
   - Choose **APK** > Select your Keystore > Select Release variant > Finish.
   - APK location: `app/release/app-release.apk`.

---

## 5. Testing the 10 User Verification Scenarios

| # | Test Scenario | Expected & Verified Behavior |
|---|---------------|------------------------------|
| 1 | **Rewarded video loads successfully** | Button triggers `StartIoAndroid.showRewardedVideo()`. Video plays in full-screen mode. |
| 2 | **User watches complete video** | `onVideoCompleted()` fires on native side. User receives +100 Coins/Votes and success animation. |
| 3 | **Coins awarded exactly once** | Nonce is registered in `processedNonces` and `consumedNonces`. Submitting the same transaction again is blocked. |
| 4 | **User skips the video** | `onVideoCompleted()` does NOT fire. Native side calls `onStartIoVideoClosed(nonce, false)`. Zero coins are awarded. |
| 5 | **Ad fails to load** | `onFailedToReceiveAd` catches error. Game displays: `"Video ad is not available right now. Please try again later."` |
| 6 | **Internet disconnected** | Loading fails safely. Safe error banner appears without freezing or crashing the game. |
| 7 | **Multiple button clicks** | `isAdRequestInProgress` flag in JS and native `mainHandler` lock prevent duplicate concurrent requests. |
| 8 | **App closed during ad** | `onVideoCompleted()` never executes. Incomplete runs award zero coins. |
| 9 | **User returns from video** | `adHidden` listener restores full-screen immersive mode. Game audio and UI resume seamlessly. |
| 10 | **Existing game functionality** | 3D Subway Runner gameplay, characters (Yogi Ji, Modi Ji, Rahul, Trump), daily rewards, missions, and saves remain 100% intact. |

---

## 6. Architecture & Security Flow

```
[ In-Game "WATCH VIDEO & EARN COINS" Button ]
                     │
                     ▼
           [ Generate Unique Nonce ]
                     │
                     ▼
   [ window.StartIoAndroid.showRewardedVideo(nonce) ]
                     │
                     ▼
       [ StartAppAd.AdMode.REWARDED_VIDEO ]
                     │
       ┌─────────────┴─────────────┐
       ▼                           ▼
[ User Skips Video ]      [ Complete 100% Video ]
       │                           │
       ▼                           ▼
  [ No Reward ]           [ VideoListener.onVideoCompleted() ]
                                   │
                                   ▼
                       [ Native Nonce Validation ]
                                   │
                                   ▼
                [ window.onStartIoVideoCompleted(nonce, 100) ]
                                   │
                                   ▼
                    [ +100 Coins Added to Save ]
```
