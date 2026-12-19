package id.limatest.ujian;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.app.NotificationManager;
import android.content.Intent;
import android.provider.Settings;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Vibrator;
import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Handler;
import android.os.Looper;
import android.os.Build;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.content.ContentValues;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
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
  // bunyi lewat jalur ALARM: tetap terdengar walau HP mode senyap / volume media kecil
  final Handler h = new Handler(Looper.getMainLooper());
  ToneGenerator sirene;
  volatile boolean siaga = false;   // true selama ujian berjalan
  int dndAwal = -1;                 // mode "Jangan Ganggu" sebelum ujian (-1 = belum diubah)
  String gagalUrl = SITUS;
  static final String HALAMAN_GAGAL = "<!doctype html><html><head><meta name=viewport content='width=device-width,initial-scale=1'>"
    + "<style>body{margin:0;font-family:sans-serif;background:#FFFCF2;color:#1B2433;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px;box-sizing:border-box}"
    + "b{font-size:22px;display:block;margin:12px 0 6px}p{color:#5B6577;margin:0 0 20px}button{font:inherit;font-weight:700;font-size:17px;padding:12px 28px;border:0;border-radius:12px;background:#1D5FBF;color:#fff}</style></head>"
    + "<body><div><div style='font-size:54px'>📶</div><b>Koneksi internet terputus</b><p>Periksa Wi-Fi atau data seluler.<br>Mencoba lagi otomatis...</p>"
    + "<button onclick='LimatestApp.ulangi()'>Coba lagi</button></div>"
    + "<script>setTimeout(function(){LimatestApp.ulangi()},5000)</script></body></html>";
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
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
        if (r.isForMainFrame()) {
          gagalUrl = r.getUrl().toString();
          v.loadDataWithBaseURL(null, HALAMAN_GAGAL, "text/html", "utf-8", null);
        }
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
    // laporkan ke halaman saat earphone/headset (kabel, USB, Bluetooth) dipasang
    AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
    if (am != null) am.registerAudioDeviceCallback(new AudioDeviceCallback() {
      @Override public void onAudioDevicesAdded(AudioDeviceInfo[] d) { for (AudioDeviceInfo x : d) if (x.isSink() && earphoneJenis(x.getType())) { kirim("earphone"); break; } }
    }, null);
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

  static boolean earphoneJenis(int t) {
    if (t == AudioDeviceInfo.TYPE_WIRED_HEADSET || t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES
      || t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO) return true;
    if (Build.VERSION.SDK_INT >= 26 && t == AudioDeviceInfo.TYPE_USB_HEADSET) return true;
    if (Build.VERSION.SDK_INT >= 31 && (t == AudioDeviceInfo.TYPE_BLE_HEADSET || t == AudioDeviceInfo.TYPE_BLE_SPEAKER)) return true;
    return false;
  }

  boolean adaEarphone() {
    AudioManager a = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
    if (a == null) return false;
    for (AudioDeviceInfo x : a.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) if (earphoneJenis(x.getType())) return true;
    return false;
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

  @Override protected void onPause() { super.onPause(); kirim("jeda"); if (siaga) sireneMulai(); }

  void maksAlarm() {
    AudioManager a = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
    if (a == null) return;
    try { a.setStreamVolume(AudioManager.STREAM_ALARM, a.getStreamMaxVolume(AudioManager.STREAM_ALARM), 0); } catch (Exception e) { }
  }
  // sirene keras: gelombang kotak penuh yang berganti nada tinggi-rendah cepat (1700 Hz / 2900 Hz, frekuensi paling nyaring di speaker HP),
  // lewat jalur ALARM dengan volume alarm dimaksimalkan, ditambah getar terus-menerus
  AudioTrack trackSirene;
  AudioTrack buatSirene() {
    final int sr = 22050, n = sr * 2;            // 2 detik, diulang
    short[] d = new short[n];
    double fase = 0;
    for (int i = 0; i < n; i++) {
      double t = i / (double) sr;
      double f = (((int) (t * 6)) % 2 == 0) ? 1700 : 2900;
      fase += f / sr;
      d[i] = (short) ((fase - Math.floor(fase)) < 0.5 ? 32000 : -32000);
    }
    AudioTrack t = new AudioTrack.Builder()
      .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
      .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(sr).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
      .setBufferSizeInBytes(n * 2).setTransferMode(AudioTrack.MODE_STATIC).build();
    t.write(d, 0, n);
    t.setLoopPoints(0, n, -1);
    t.setVolume(1.0f);
    return t;
  }
  @SuppressWarnings("deprecation")
  void getar(boolean nyala) {
    try {
      Vibrator vb = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
      if (vb == null) return;
      if (nyala) vb.vibrate(new long[] { 0, 500, 150 }, 0); else vb.cancel();
    } catch (Exception e) { }
  }
  void sireneMulai() {
    h.post(() -> {
      try {
        maksAlarm();
        try {
          if (trackSirene == null) trackSirene = buatSirene();
          trackSirene.stop();
          trackSirene.reloadStaticData();
          trackSirene.play();
        } catch (Exception e) {            // cadangan: nada darurat bawaan
          if (sirene == null) sirene = new ToneGenerator(AudioManager.STREAM_ALARM, 100);
          sirene.startTone(ToneGenerator.TONE_CDMA_EMERGENCY_RINGBACK);
        }
        getar(true);
      } catch (Exception e) { }
    });
  }
  void sireneStop() {
    h.post(() -> {
      try { if (trackSirene != null) trackSirene.stop(); } catch (Exception e) { }
      try { if (sirene != null) sirene.stopTone(); } catch (Exception e) { }
      getar(false);
    });
  }
  // "Jangan Ganggu" (hanya alarm): telepon & notifikasi diam selama ujian, sirene tetap bunyi lewat jalur alarm
  boolean dndIzin() {
    NotificationManager n = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
    return n != null && n.isNotificationPolicyAccessGranted();
  }
  void dndNyala() {
    try {
      NotificationManager n = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
      if (n == null || !n.isNotificationPolicyAccessGranted() || dndAwal != -1) return;
      dndAwal = n.getCurrentInterruptionFilter();
      n.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALARMS);
    } catch (Exception e) { dndAwal = -1; }
  }
  void dndMati() {
    try {
      NotificationManager n = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
      if (n != null && dndAwal != -1 && n.isNotificationPolicyAccessGranted()) n.setInterruptionFilter(dndAwal);
    } catch (Exception e) { }
    dndAwal = -1;
  }
  @Override protected void onDestroy() { dndMati(); try { if (trackSirene != null) trackSirene.release(); } catch (Exception e) { } getar(false); super.onDestroy(); }
  void tit(int n) {
    h.post(() -> {
      try {
        maksAlarm();
        final ToneGenerator t = new ToneGenerator(AudioManager.STREAM_ALARM, 100);
        for (int i = 0; i < n; i++) h.postDelayed(() -> { try { t.startTone(ToneGenerator.TONE_PROP_BEEP, 300); } catch (Exception e) { } }, 150 + i * 550L);
        h.postDelayed(() -> { try { t.release(); } catch (Exception e) { } }, 150 + n * 550L + 600);
      } catch (Exception e) { }
    });
  }

  /** Dipanggil dari JavaScript sebagai window.LimatestApp.xxx() */
  class Jembatan {
    @JavascriptInterface public String versi() { return "4"; }
    /** Simpan berkas (mis. Excel dari XLSX.writeFile) ke folder Download. */
    @JavascriptInterface public boolean simpanFile(String nama, String base64, String mime) {
      try {
        String n = nama == null ? "limatest.xlsx" : nama.replaceAll("[\\\\/:*?\"<>|]", "_");
        byte[] data = Base64.decode(base64, Base64.DEFAULT);
        if (Build.VERSION.SDK_INT >= 29) {
          ContentValues cv = new ContentValues();
          cv.put(MediaStore.Downloads.DISPLAY_NAME, n);
          cv.put(MediaStore.Downloads.MIME_TYPE, mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
          cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
          Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
          if (u == null) return false;
          try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(data); }
        } else {
          File d = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
          if (d == null) return false;
          d.mkdirs();
          try (FileOutputStream o = new FileOutputStream(new File(d, n))) { o.write(data); }
        }
        runOnUiThread(() -> Toast.makeText(Utama.this, "Tersimpan di folder Download: " + n, Toast.LENGTH_LONG).show());
        return true;
      } catch (Exception e) { return false; }
    }
    @JavascriptInterface public boolean earphone() { return adaEarphone(); }
    @JavascriptInterface public void bunyiTit(int n) { tit(Math.max(1, Math.min(n, 6))); }
    @JavascriptInterface public void sireneNyala() { sireneMulai(); }
    @JavascriptInterface public void sireneMati() { sireneStop(); }
    @JavascriptInterface public void siagaUjian(boolean ya) { siaga = ya; if (ya) runOnUiThread(() -> dndNyala()); else { sireneStop(); runOnUiThread(() -> dndMati()); } }
    @JavascriptInterface public boolean dndIzin() { return Utama.this.dndIzin(); }
    @JavascriptInterface public void dndMinta() {
      runOnUiThread(() -> { try { startActivity(new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)); } catch (Exception e) { } });
    }
    @JavascriptInterface public void ulangi() { runOnUiThread(() -> web.loadUrl(gagalUrl)); }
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
