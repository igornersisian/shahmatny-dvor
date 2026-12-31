package ru.shahmatnydvor.game;
import static org.junit.Assert.*;
import android.content.Intent; import android.net.Uri; import android.os.Looper; import android.view.*; import android.webkit.*; import android.widget.FrameLayout;
import java.io.*; import java.lang.reflect.*; import java.util.*;
import org.junit.*; import org.junit.runner.RunWith;
import org.robolectric.*; import org.robolectric.android.controller.ActivityController; import org.robolectric.annotation.*; import org.robolectric.shadows.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk = 35) @LooperMode(LooperMode.Mode.PAUSED)
public class GameTest {
  static Object f(Object o, String n) throws Exception { Field x = MainActivity.class.getDeclaredField(n); x.setAccessible(true); return x.get(o); }
  static WebResourceRequest req(final String u, final boolean g) { return new WebResourceRequest() { public Uri getUrl() { return Uri.parse(u); } public boolean isForMainFrame() { return false; } public boolean isRedirect() { return false; } public boolean hasGesture() { return g; } public String getMethod() { return "GET"; } public Map<String, String> getRequestHeaders() { return Collections.emptyMap(); } }; }
  static byte[] all(InputStream in) throws IOException { return in.readAllBytes(); }
  static void idle() { Shadows.shadowOf(Looper.getMainLooper()).idle(); }
  WebView web(MainActivity a) throws Exception { return (WebView) f(a, "web"); }
  Object js(MainActivity a) throws Exception { return Shadows.shadowOf(web(a)).getJavascriptInterface("DvorApp"); }
  static Object call(Object o, String n, Object... p) throws Exception { for (Method m : o.getClass().getDeclaredMethods()) if (m.getName().equals(n) && m.getAnnotation(JavascriptInterface.class) != null) { m.setAccessible(true); return m.invoke(o, p); } throw new Exception("нет " + n); }

  @Test public void starts() throws Exception {
    MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get(); idle();
    assertEquals("https://appassets.androidplatform.net/index.html", Shadows.shadowOf(web(a)).getLastLoadedUrl());
    WebSettings s = web(a).getSettings(); assertTrue(s.getJavaScriptEnabled()); assertTrue(s.getDomStorageEnabled()); assertFalse(s.getMediaPlaybackRequiresUserGesture()); assertEquals(100, s.getTextZoom());
    assertEquals("Шахматный двор", a.getString(a.getApplicationInfo().labelRes)); assertTrue((a.getWindow().getAttributes().flags & WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) != 0);
    Shadows.shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMinutes(4)); assertTrue((a.getWindow().getAttributes().flags & WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) == 0);
  }
  @Test public void files() throws Exception {
    MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get(); WebViewClient c = Shadows.shadowOf(web(a)).getWebViewClient(); int n = 0;
    File root = new File(System.getProperty("app")); ArrayDeque<File> q = new ArrayDeque<>(List.of(root));
    while (!q.isEmpty()) { File d = q.poll(); for (File x : d.listFiles()) { if (x.isDirectory()) { q.add(x); continue; } String p = root.toPath().relativize(x.toPath()).toString().replace('\\', '/'); WebResourceResponse r = c.shouldInterceptRequest(web(a), req("https://appassets.androidplatform.net/" + p + (p.endsWith("stockfish.js") ? "#x" : ""), false)); assertEquals(p, 200, r.getStatusCode()); byte[] b = all(r.getData()), w = java.nio.file.Files.readAllBytes(x.toPath()); if (!p.equals("index.html")) assertArrayEquals(p, w, b); assertNotEquals(p, "application/octet-stream", r.getMimeType()); n++; } }
    assertTrue("файлов " + n, n > 80); System.out.println("файлов отдано " + n);
    assertEquals("application/wasm", c.shouldInterceptRequest(web(a), req("https://appassets.androidplatform.net/engine/stockfish.wasm", false)).getMimeType());
    for (String u : new String[] { "https://example.com/", "http://appassets.androidplatform.net/index.html", "https://appassets.androidplatform.net/../x", "https://appassets.androidplatform.net/favicon.ico" }) assertEquals(u, 404, c.shouldInterceptRequest(web(a), req(u, false)).getStatusCode());
  }
  @Test public void progress() throws Exception {
    ActivityController<MainActivity> k = Robolectric.buildActivity(MainActivity.class).setup(); assertEquals("", call(js(k.get()), "load"));
    StringBuilder big = new StringBuilder(); for (int i = 0; i < 60000; i++) big.append("ход "); String last = null; for (int i = 0; i < 40; i++) { last = "{\"v\":1,\"n\":" + i + ",\"t\":\"" + big + "\"}"; call(js(k.get()), "save", last); }
    assertEquals(last, call(js(k.get()), "load")); k.pause(); File s = new File(k.get().getFilesDir(), "save.json"); assertEquals(last, new String(java.nio.file.Files.readAllBytes(s.toPath()), "UTF-8")); k.stop().destroy();
    MainActivity b = Robolectric.buildActivity(MainActivity.class).setup().get(); assertEquals(last, call(js(b), "load")); assertFalse(new File(b.getFilesDir(), "save.tmp").exists());
  }
  @Test public void back() throws Exception {
    MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get(); a.onBackPressed(); idle(); assertEquals("!!(window.D&&D.U&&D.U.back&&D.U.back())", Shadows.shadowOf(web(a)).getLastEvaluatedJavascript());
    Shadows.shadowOf(web(a)).getLastEvaluatedJavascriptCallback().onReceiveValue("true"); assertFalse(a.isFinishing());
    Shadows.shadowOf(web(a)).getLastEvaluatedJavascriptCallback().onReceiveValue("false"); assertFalse("не закрывается, а сворачивается", a.isFinishing());
  }
  @Test public void links() throws Exception {
    MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get(); WebViewClient c = Shadows.shadowOf(web(a)).getWebViewClient();
    assertTrue(c.shouldOverrideUrlLoading(web(a), req("https://github.com/nmrugg/stockfish.js", true))); Intent i = Shadows.shadowOf(a).getNextStartedActivity(); assertEquals("https://github.com/nmrugg/stockfish.js", i.getDataString()); assertFalse(c.shouldOverrideUrlLoading(web(a), req("https://appassets.androidplatform.net/index.html", false)));
  }
  @Test public void padding() throws Exception {
    MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get(); FrameLayout r = (FrameLayout) f(a, "root");
    WindowInsets in = new WindowInsets.Builder().setInsets(WindowInsets.Type.statusBars(), android.graphics.Insets.of(0, 70, 0, 0)).setInsets(WindowInsets.Type.navigationBars(), android.graphics.Insets.of(0, 0, 0, 48)).setInsets(WindowInsets.Type.ime(), android.graphics.Insets.of(0, 0, 0, 0)).build();
    r.dispatchApplyWindowInsets(in); assertEquals(70, r.getPaddingTop()); assertEquals(48, r.getPaddingBottom());
    r.dispatchApplyWindowInsets(new WindowInsets.Builder(in).setInsets(WindowInsets.Type.ime(), android.graphics.Insets.of(0, 0, 0, 900)).build()); assertEquals(900, r.getPaddingBottom());
  }
  @Test @Config(sdk = 35, qualifiers = "+night") public void night() throws Exception { MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get(); assertEquals(true, call(js(a), "dark")); call(js(a), "bars", true); idle(); assertEquals(0, a.getWindow().getDecorView().getSystemUiVisibility() & View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR); }
  @Test public void shop() throws Exception {
    assertTrue(Pages.shop("https", "pay.ru", -1, "pay.ru")); for (String[] x : new String[][] { { "http", "pay.ru" }, { "https", "pay.ru.evil.ru" }, { "https", "evil.ru" }, { "https", null } }) assertFalse(Pages.shop(x[0], x[1], -1, "pay.ru")); assertFalse(Pages.shop("https", "", -1, "")); assertFalse(Pages.shop("https", "pay.ru", 8080, "pay.ru"));
    MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get(); call(js(a), "open", "https://auth.robokassa.ru/Merchant/Index.aspx?x=1"); idle(); assertEquals("https://auth.robokassa.ru/Merchant/Index.aspx?x=1", Shadows.shadowOf(a).getNextStartedActivity().getDataString());
    for (String u : new String[] { "intent://x", "javascript:alert(1)", "file:///data/x", null }) call(js(a), "open", u); idle(); assertNull(Shadows.shadowOf(a).getNextStartedActivity());
    call(js(a), "copy", "7K2M"); idle(); assertEquals("7K2M", ((android.content.ClipboardManager) a.getSystemService("clipboard")).getPrimaryClip().getItemAt(0).getText().toString()); assertEquals(false, call(js(a), "adReady")); assertEquals(false, call(js(a), "adShow"));
  }
  @Test public void rotate() throws Exception { ActivityController<MainActivity> k = Robolectric.buildActivity(MainActivity.class).setup(); WebView w = web(k.get()); android.content.res.Configuration c = new android.content.res.Configuration(k.get().getResources().getConfiguration()); c.orientation = 2; c.uiMode = 0x21; k.configurationChange(c); idle(); assertSame("страница та же", w, web(k.get())); }
  @Test public void crash() throws Exception { MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get(); assertTrue(Shadows.shadowOf(web(a)).getWebViewClient().onRenderProcessGone(web(a), null)); idle(); }
}
