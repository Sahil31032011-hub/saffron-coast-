# Saffron Coast advertising setup

## Current implementation

The game now reserves banner placements on the main menu, Garage, and Pause screen. It also includes optional rewarded offers for:
- $300 emergency cash
- 50% petrol
- one full vehicle repair
- police bail (the normal cash option is $300)

There are no ads over the active driving view. Rewarded offers are optional. A reward is granted only after the ad provider calls the completion callback.

## Important: ads are not live yet

The game does not contain an ad-network account, publisher ID, ad-unit IDs, or provider SDK. The visible boxes are reserved placements, not live ads. Do not claim ad revenue or test impressions until a provider is approved and configured.

## Provider adapter contract

Load your provider SDK and define `window.SaffronAdsProvider` **before the main game script** in `index.html`.

The game expects:

```js
window.SaffronAdsProvider = {
  // Render the provider's responsive banner into this element.
  // placement is one of: menu-banner, garage-banner, pause-banner, reward-panel
  renderBanner: function (element, placement) {
    // Call the ad network's documented banner API here.
  },

  // Start a user-initiated rewarded video.
  // Call onReward ONLY from the provider's verified reward/completion event.
  // Call onClose if the user closes or finishes without a reward.
  // Call onError if the provider cannot show the ad.
  showRewarded: function (options) {
    // options.placement:
    // emergency_cash, fuel_50_percent, free_repair, police_bail
    // options.onReward()
    // options.onClose()
    // options.onError()
    // Connect these callbacks to the provider's official SDK events.
  }
};
```

Do not call `options.onReward()` merely because the video started, because a timer elapsed, or because the user closed the video. Only the ad network's verified reward event may grant the game reward.

## Recommended launch checklist

1. Choose an ad provider that explicitly supports HTML5/browser games and rewarded video.
2. Have an adult account holder complete the provider's registration and payment/tax setup if the developer is under 18.
3. Review the provider's rules for game placements, consent, privacy, age suitability, and traffic quality.
4. Add the provider's official SDK and publisher/ad-unit IDs using its current documentation.
5. Implement the adapter above and test in the provider's test mode first.
6. Confirm banners render in the three reserved spaces and rewarded callbacks fire only after verified completion.
7. Test on desktop and mobile, including ad blockers, no-fill responses, offline mode, and repeated clicks.
8. Publish only after the provider approves the site and ad placements.

Never click your own live ads, encourage players to click ads, refresh ads artificially, or show ads over driving controls. Ad inventory and earnings are not guaranteed.
