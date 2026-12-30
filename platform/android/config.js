// Android build settings. Values here are the SAFE DEFAULTS (Google test ads, placeholder URLs).
// The build (build/build.mjs) injects window.BUILD_CONFIG before this file: debug/APK builds keep test ads, release builds must supply real values (see docs/ANDROID.md).
const PLATFORM_CONFIG = (() => {
  const B = window.BUILD_CONFIG || {};
  return {
    testAds: B.testAds !== undefined ? !!B.testAds : true,
    admob: Object.assign({
      rewardedUnitId:     'ca-app-pub-3940256099942544/5224354917',   // Google's public TEST rewarded unit
      interstitialUnitId: 'ca-app-pub-3940256099942544/1033173712',   // Google's public TEST interstitial unit
    }, B.admob || {}),
    // FAMILIES POLICY: every user is treated as a child (no age screen needed). Do not change without re-reading the Families Policy.
    ads: { childDirected: true, underAgeOfConsent: true, maxRating: 'General', interstitialEnabled: true /* only on Rematch, after the tutorial or 3 minutes of play */ },
    privacyUrl: B.privacyUrl || 'https://example.com/privacy',
    supportEmail: B.supportEmail || 'support@example.com',
  };
})();
// Event names copied from @capacitor-community/admob 9.1.1 (dist/esm/*/…-plugin-events.enum.js). The game has no bundler, so it cannot import the enums.
const AD_EVENTS = {
  rw: { Loaded: 'onRewardedVideoAdLoaded', FailedToLoad: 'onRewardedVideoAdFailedToLoad', Showed: 'onRewardedVideoAdShowed', FailedToShow: 'onRewardedVideoAdFailedToShow', Dismissed: 'onRewardedVideoAdDismissed', Rewarded: 'onRewardedVideoAdReward' },
  mid: { Loaded: 'interstitialAdLoaded', FailedToLoad: 'interstitialAdFailedToLoad', Showed: 'interstitialAdShowed', FailedToShow: 'interstitialAdFailedToShow', Dismissed: 'interstitialAdDismissed' },
};
