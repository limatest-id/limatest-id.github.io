package id.limatest.ujian;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Limatest: bingkai Android untuk situs limatest-id.github.io, dengan kunci layar (sematkan aplikasi),
 *  blokir screenshot saat ujian, kontrol volume, dan laporan jendela ganda ke halaman. */
public class Utama extends Activity {
  static final String SITUS = "https://limatest-id.github.io/";
  static final int REQ_FILE = 7;
  WebView web;
  ValueCallback<Uri[]> pilihFile;

  @Override protected void onCreate(Bundle simpan) {
    super.onCreate(simpan);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    getWindow().setStatusBarColor(Color.parseColor("#FFFCF2"));
    getWindow().getDecorView().setSystemUiVisibility(android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
    web = new WebView(this);
    web.setBackgroundColor(Color.parseColor("#FFFCF2"));
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setSupportMultipleWindows(false);
    s.setUserAgentString(s.getUserAgentString() + " LimatestApp/2");
    web.addJavascriptInterface(new Jembatan(), "LimatestApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl(); String h = u.getHost();
        if (h != null && (h.equals("limatest-id.github.io") || h.endsWith(".firebaseapp.com"))) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (pilihFile != null) pilihFile.onReceiveValue(null);
        pilihFile = cb;
        try { startActivityForResult(p.createIntent(), REQ_FILE); }
        catch (Exception e) { pilihFile = null; return false; }
        return true;
      }
    });
    if (simpan != null) web.restoreState(simpan); else web.loadUrl(alamat(getIntent()));
  }

  /** link limatest-id.github.io dari WhatsApp dll. dibuka di aplikasi; selain itu halaman utama */
  static String alamat(Intent i) {
    Uri u = i != null ? i.getData() : null;
    if (u != null && "https".equals(u.getScheme()) && "limatest-id.github.io".equals(u.getHost())) {
      String p = u.getPath();
      if (p == null || !p.startsWith("/unduh/")) return u.toString();
    }
    return SITUS;
  }

  @Override protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    if (i != null && i.getData() != null && web != null) web.loadUrl(alamat(i));
  }

  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }

  @Override protected void onActivityResult(int req, int hasil, Intent data) {
    if (req == REQ_FILE && pilihFile != null) {
      pilihFile.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(hasil, data));
      pilihFile = null; return;
    }
    super.onActivityResult(req, hasil, data);
  }

  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    if (web.canGoBack()) web.goBack(); else super.onBackPressed();
  }

  void kirim(String ev) {
    if (web == null) return;
    web.post(() -> web.evaluateJavascript("window.dispatchEvent(new CustomEvent('lt-app',{detail:'" + ev + "'}))", null));
  }

  @SuppressWarnings("deprecation")
  @Override public void onMultiWindowModeChanged(boolean ganda) {
    super.onMultiWindowModeChanged(ganda);
    if (ganda) kirim("ganda");
  }

  @Override public void onWindowFocusChanged(boolean fokus) {
    super.onWindowFocusChanged(fokus);
    kirim(fokus ? "fokus" : "blur");
  }

  @Override protected void onPause() { super.onPause(); kirim("jeda"); }

  /** Dipanggil dari JavaScript sebagai window.LimatestApp.xxx() */
  class Jembatan {
    @JavascriptInterface public String versi() { return "2"; }
    @JavascriptInterface public void kunci() { runOnUiThread(() -> { try { startLockTask(); } catch (Exception e) { } }); }
    @JavascriptInterface public void lepas() { runOnUiThread(() -> { try { stopLockTask(); } catch (Exception e) { } }); }
    @JavascriptInterface public boolean terkunci() {
      ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
      return am != null && am.getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_NONE;
    }
    @JavascriptInterface public boolean ganda() { return isInMultiWindowMode() || isInPictureInPictureMode(); }
    @JavascriptInterface public void aman(boolean ya) {
      runOnUiThread(() -> {
        if (ya) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
      });
    }
    @JavascriptInterface public int volume() {
      AudioManager a = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
      if (a == null) return 100;
      int m = a.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
      return m > 0 ? Math.round(100f * a.getStreamVolume(AudioManager.STREAM_MUSIC) / m) : 100;
    }
    @JavascriptInterface public void volumeMaks() {
      AudioManager a = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
      if (a == null) return;
      try { a.setStreamVolume(AudioManager.STREAM_MUSIC, a.getStreamMaxVolume(AudioManager.STREAM_MUSIC), 0); } catch (Exception e) { }
    }
  }
}
