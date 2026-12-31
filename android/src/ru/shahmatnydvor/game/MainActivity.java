package ru.shahmatnydvor.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

/** Окно игры: страница из самого файла, сохранение, кнопка «Назад», поля под часы и жесты. */
public final class MainActivity extends Activity {
  private static final int LIGHT = Color.rgb(251, 248, 244), DARK = Color.rgb(27, 23, 32);
  private static final long AWAKE = 3 * 60 * 1000;
  private FrameLayout root;
  private WebView web;
  private Save save;
  private Ads ads;
  private String payHost;

  private final Runnable sleep = new Runnable() {
    @Override public void run() { getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }
  };

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    save = new Save(getFilesDir());
    ads = new Ads(this, new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript("window.D&&D.adDone&&D.adDone()", null); } });
    payHost = getString(R.string.pay_host);
    root = new FrameLayout(this);
    root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
      @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) { return pad(v, in); }
    });
    setContentView(root);
    bars(night());
    try {
      web = new WebView(this);
    } catch (RuntimeException e) { // встроенный браузер выключен или как раз обновляется
      say("Игре нужен компонент «Android System WebView». Включи или обнови его в магазине приложений и открой игру снова.", true);
      return;
    }
    setUp(web);
    root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    web.loadUrl(Pages.START);
    PackageInfo p = WebView.getCurrentWebViewPackage();
    int have = p == null ? 0 : Pages.major(p.versionName);
    if (have > 0 && have < Pages.NEED) say("Компонент «Android System WebView» на телефоне старый, игра может выглядеть криво. Обнови его в магазине приложений.", false);
  }

  private void setUp(WebView w) {
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setSupportZoom(false);
    s.setTextZoom(100); // размеры на экране игры подобраны под доску
    w.setBackgroundColor(Color.TRANSPARENT);
    w.setOverScrollMode(View.OVER_SCROLL_NEVER);
    w.setVerticalScrollBarEnabled(false);
    w.setHorizontalScrollBarEnabled(false);
    w.addJavascriptInterface(new Bridge(), "DvorApp");
    w.setWebViewClient(new Client());
  }

  /* ---------- Страница ---------- */
  private final class Client extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      String scheme = u.getScheme();
      if ("data".equals(scheme) || "blob".equals(scheme)) return null;
      if (Pages.shop(scheme, u.getHost(), u.getPort(), payHost)) return null; // единственный адрес, куда игра ходит сама
      String path = Pages.asset(scheme, u.getHost(), u.getPath());
      if (path != null) try {
        String mime = Pages.mime(path);
        return new WebResourceResponse(mime, Pages.charset(mime), 200, "OK", Collections.singletonMap("Cache-Control", "no-cache"), getAssets().open(path));
      } catch (IOException ignored) { }
      return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    /** Ссылки из «О приложении» открывает браузер телефона, игра остаётся на месте */
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (Pages.HOST.equals(u.getHost())) return false;
      if ("https".equals(u.getScheme()) && r.hasGesture()) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { }
      return true;
    }

    /** Системе не хватило памяти: поднимаем страницу заново, партия лежит в сохранении */
    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      if (v == web) { root.removeView(web); web.destroy(); web = null; recreate(); }
      return true;
    }
  }

  /** То, что игра может попросить у телефона. Методы зовутся не из главного потока. */
  private final class Bridge {
    @JavascriptInterface public String load() { return save.load(); }
    @JavascriptInterface public void save(String s) { if (s != null && s.length() > 1) save.put(s); }
    @JavascriptInterface public boolean dark() { return night(); }
    /** Страница оплаты открывается в браузере телефона: там работают приложения банков и видно адрес */
    @JavascriptInterface public void open(final String url) {
      final Uri u = Uri.parse(String.valueOf(url));
      if (!"https".equals(u.getScheme())) return;
      runOnUiThread(new Runnable() { @Override public void run() { try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { } } });
    }
    @JavascriptInterface public void copy(final String s) {
      runOnUiThread(new Runnable() { @Override public void run() { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("код", String.valueOf(s))); } });
    }
    @JavascriptInterface public boolean adReady() { return ads.ready(); }
    @JavascriptInterface public void adLoad(final String unit) { runOnUiThread(new Runnable() { @Override public void run() { ads.load(unit); } }); }
    @JavascriptInterface public boolean adShow() { if (!ads.ready()) return false; runOnUiThread(new Runnable() { @Override public void run() { ads.show(); } }); return true; }
    @JavascriptInterface public void bars(final boolean dark) {
      runOnUiThread(new Runnable() { @Override public void run() { MainActivity.this.bars(dark); } });
    }
  }

  /* ---------- Назад, сворачивание ---------- */
  @Override public void onBackPressed() {
    if (web == null) { finish(); return; }
    web.evaluateJavascript("!!(window.D&&D.U&&D.U.back&&D.U.back())", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
    });
  }

  @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); awake(); }

  @Override protected void onPause() { if (web != null) web.onPause(); save.flush(1500); super.onPause(); }

  @Override protected void onDestroy() { root.removeCallbacks(sleep); if (web != null) { root.removeView(web); web.destroy(); web = null; } super.onDestroy(); }

  /** Пока думают над ходом, экран не гаснет, но только три минуты после последнего касания */
  @Override public boolean dispatchTouchEvent(MotionEvent e) { if (e.getActionMasked() == MotionEvent.ACTION_DOWN) awake(); return super.dispatchTouchEvent(e); }

  private void awake() {
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    root.removeCallbacks(sleep); root.postDelayed(sleep, AWAKE);
  }

  /* ---------- Вид ---------- */
  private boolean night() { return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; }

  @Override public void onConfigurationChanged(Configuration c) {
    super.onConfigurationChanged(c);
    if (web != null) web.evaluateJavascript("window.D&&D.U&&D.U.theme&&D.U.theme()", null); else bars(night());
  }

  @SuppressWarnings("deprecation")
  private void bars(boolean dark) {
    Window w = getWindow();
    int bg = dark ? DARK : LIGHT;
    root.setBackgroundColor(bg);
    w.setStatusBarColor(bg);
    w.setNavigationBarColor(bg);
    int f = w.getDecorView().getSystemUiVisibility(), light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
    w.getDecorView().setSystemUiVisibility(dark ? f & ~light : f | light);
  }

  /** Поля под часы, вырез камеры, полоску жестов и клавиатуру. На новых Android окно занимает весь экран, на старых поля уже нулевые. */
  @SuppressWarnings("deprecation")
  private static WindowInsets pad(View v, WindowInsets in) {
    if (Build.VERSION.SDK_INT >= 30) {
      Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
      v.setPadding(i.left, i.top, i.right, i.bottom);
      return WindowInsets.CONSUMED;
    }
    v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
    return in.consumeSystemWindowInsets();
  }

  private void say(String text, final boolean stop) {
    new AlertDialog.Builder(this).setMessage(text).setCancelable(!stop).setPositiveButton("Понятно", new android.content.DialogInterface.OnClickListener() {
      @Override public void onClick(android.content.DialogInterface d, int k) { if (stop) finish(); }
    }).show();
  }
}
