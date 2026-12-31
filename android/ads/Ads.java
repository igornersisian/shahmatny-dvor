package ru.shahmatnydvor.game;

import android.app.Activity;
import com.yandex.mobile.ads.common.AdError;
import com.yandex.mobile.ads.common.AdRequest;
import com.yandex.mobile.ads.common.AdRequestError;
import com.yandex.mobile.ads.common.ImpressionData;
import com.yandex.mobile.ads.interstitial.InterstitialAd;
import com.yandex.mobile.ads.interstitial.InterstitialAdEventListener;
import com.yandex.mobile.ads.interstitial.InterstitialAdLoadListener;
import com.yandex.mobile.ads.interstitial.InterstitialAdLoader;

/** Реклама между партиями, Yandex Mobile Ads SDK. Закрывающая кнопка у неё своя. Всё, кроме ready, зовётся из главного потока. */
final class Ads {
  private static final String DEMO = "demo-interstitial-yandex";
  private final Activity act;
  private final Runnable closed;
  private InterstitialAdLoader loader;
  private volatile InterstitialAd ad;
  private boolean busy;

  Ads(Activity a, Runnable done) { act = a; closed = done; }

  boolean ready() { return ad != null; }

  void load(String unit) {
    if (ad != null || busy) return;
    busy = true;
    if (loader == null) loader = new InterstitialAdLoader(act);
    loader.loadAd(new AdRequest.Builder(unit == null || unit.isEmpty() ? DEMO : unit).build(), new InterstitialAdLoadListener() {
      @Override public void onAdLoaded(InterstitialAd x) { ad = x; busy = false; }
      @Override public void onAdFailedToLoad(AdRequestError e) { busy = false; } // нет сети или рекламы: игра идёт дальше
    });
  }

  void show() {
    final InterstitialAd x = ad;
    if (x == null) { closed.run(); return; }
    ad = null;
    x.setAdEventListener(new InterstitialAdEventListener() {
      @Override public void onAdShown() { }
      @Override public void onAdFailedToShow(AdError e) { end(x); }
      @Override public void onAdDismissed() { end(x); }
      @Override public void onAdClicked() { }
      @Override public void onAdImpression(ImpressionData d) { }
    });
    x.show(act);
  }

  private void end(InterstitialAd x) { x.setAdEventListener(null); closed.run(); }
}
