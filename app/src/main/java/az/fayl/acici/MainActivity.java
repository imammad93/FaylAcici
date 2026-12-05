package az.fayl.acici;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.os.Parcelable;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.content.ClipData;
import android.content.UriPermission;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String HOST = "app.local";
    private static final int PICK = 41;
    private static final int SAVE = 42;
    private static final int PICK2 = 43;
    private static final int RW = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;

    /** JS-ə açılmış fayllar: id → URI. JS yalnız bu id-lər vasitəsilə fayl oxuya/paylaşa bilər. */
    private final Map<String, Uri> files = new java.util.concurrent.ConcurrentHashMap<>();
    private final Map<String, Boolean> writable = new java.util.concurrent.ConcurrentHashMap<>();
    private volatile String currentId;
    private volatile String pendingId;
    private final List<String> pendingList = new ArrayList<>();
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;

    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private volatile Uri pendingUri;
    private volatile String pendingName = "fayl";
    private volatile String pendingMime = "";
    private volatile boolean pendingWritable = false;
    /** Gözləyən "Fərqli saxla" əməliyyatı: müvəqqəti fayl + JS callback id */
    private File saveTmp;
    private String saveId;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 21) {
            w.setStatusBarColor(Color.parseColor("#24162b"));
            w.setNavigationBarColor(Color.parseColor("#1a0f1f"));
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#1a0f1f"));
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setMediaPlaybackRequiresUserGesture(true);

        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return serve(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (ActivityNotFoundException ignored) {
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(i, PICK);
                } catch (ActivityNotFoundException e) {
                    Intent g = new Intent(Intent.ACTION_GET_CONTENT);
                    g.addCategory(Intent.CATEGORY_OPENABLE);
                    g.setType("*/*");
                    try {
                        startActivityForResult(Intent.createChooser(g, "Fayl seç"), PICK);
                    } catch (ActivityNotFoundException e2) {
                        chooser = null;
                        return false;
                    }
                }
                return true;
            }
        });

        takeIntent(getIntent());
        web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (takeIntent(intent)) {
            web.evaluateJavascript("window.onExternal&&window.onExternal()", null);
        }
    }

    private boolean takeIntent(Intent in) {
        if (in == null) return false;
        String a = in.getAction();
        List<Uri> list = new ArrayList<>();
        if (Intent.ACTION_VIEW.equals(a) || Intent.ACTION_EDIT.equals(a)) {
            if (in.getData() != null) list.add(in.getData());
        } else if (Intent.ACTION_SEND.equals(a)) {
            Parcelable p = in.getParcelableExtra(Intent.EXTRA_STREAM);
            if (p instanceof Uri) list.add((Uri) p);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(a)) {
            ArrayList<Parcelable> ps = in.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (ps != null) for (Parcelable p : ps) if (p instanceof Uri) list.add((Uri) p);
            if (list.isEmpty() && in.getClipData() != null) {
                ClipData cd = in.getClipData();
                for (int i = 0; i < cd.getItemCount(); i++) if (cd.getItemAt(i).getUri() != null) list.add(cd.getItemAt(i).getUri());
            }
        }
        if (list.isEmpty()) return false;
        synchronized (pendingList) {
            pendingList.clear();
            for (Uri u : list) {
                if (!"content".equals(u.getScheme()) && !"file".equals(u.getScheme())) continue;
                boolean w = "content".equals(u.getScheme()) && ((in.getFlags() & Intent.FLAG_GRANT_WRITE_URI_PERMISSION) != 0
                        || checkCallingOrSelfUriPermission(u, Intent.FLAG_GRANT_WRITE_URI_PERMISSION) == PackageManager.PERMISSION_GRANTED);
                pendingList.add(register(u, w));
            }
            if (pendingList.isEmpty()) return false;
            pendingId = pendingList.get(0);
        }
        Uri u = files.get(pendingId);
        pendingUri = u;
        pendingName = nameOf(u);
        String mime = list.size() == 1 ? in.getType() : null;
        pendingMime = mime != null ? mime : mimeOf(u);
        pendingWritable = Boolean.TRUE.equals(writable.get(pendingId));
        return true;
    }

    private String register(Uri u, boolean w) {
        synchronized (files) {
            for (Map.Entry<String, Uri> e : files.entrySet()) {
                if (e.getValue().equals(u)) { if (w) writable.put(e.getKey(), true); return e.getKey(); }
            }
            String id = "f" + Long.toString(System.nanoTime(), 36);
            files.put(id, u);
            writable.put(id, w);
            return id;
        }
    }

    private String nameOf(Uri u) {
        String name = null;
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) name = c.getString(0);
        } catch (Exception ignored) {
        }
        if (name == null) name = u.getLastPathSegment();
        return name == null ? "fayl" : name;
    }

    private long sizeOf(Uri u) {
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.SIZE}, null, null, null)) {
            if (c != null && c.moveToFirst() && !c.isNull(0)) return c.getLong(0);
        } catch (Exception ignored) {
        }
        return -1;
    }

    private String mimeOf(Uri u) {
        String m = null;
        try { m = getContentResolver().getType(u); } catch (Exception ignored) { }
        if (m == null || m.isEmpty() || "application/octet-stream".equals(m)) m = mimeFromName(nameOf(u));
        return m;
    }

    private String fileJson(String id) {
        Uri u = files.get(id);
        if (u == null) return "null";
        return "{\"id\":" + q(id) + ",\"name\":" + q(nameOf(u)) + ",\"mime\":" + q(mimeOf(u))
                + ",\"size\":" + sizeOf(u) + ",\"writable\":" + (Boolean.TRUE.equals(writable.get(id)) ? "true" : "false")
                + ",\"uri\":" + q(u.toString()) + "}";
    }

    private boolean isPersisted(Uri u) {
        for (UriPermission p : getContentResolver().getPersistedUriPermissions()) if (p.getUri().equals(u) && p.isReadPermission()) return true;
        return false;
    }

    private boolean isPersistedWrite(Uri u) {
        for (UriPermission p : getContentResolver().getPersistedUriPermissions()) if (p.getUri().equals(u) && p.isWritePermission()) return true;
        return false;
    }

    private WebResourceResponse serve(Uri u) {
        if (!HOST.equals(u.getHost())) return null;
        String path = u.getPath();
        if (path == null || path.equals("/")) path = "/index.html";
        try {
            if (path.equals("/__file")) {
                String id = u.getQueryParameter("id");
                Uri p = id != null ? files.get(id) : pendingUri;
                if (p == null) return notFound();
                InputStream in = getContentResolver().openInputStream(p);
                return withHeaders(new WebResourceResponse("application/octet-stream", null, in));
            }
            String rel = path.substring(1);
            if (rel.contains("..")) return notFound();
            InputStream in = getAssets().open(rel);
            return withHeaders(new WebResourceResponse(mimeOf(rel), "utf-8", in));
        } catch (Exception e) {
            return notFound();
        }
    }

    private static WebResourceResponse withHeaders(WebResourceResponse r) {
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-store");
        r.setResponseHeaders(h);
        return r;
    }

    private static WebResourceResponse notFound() {
        WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
        r.setStatusCodeAndReasonPhrase(404, "Not Found");
        return r;
    }

    private static String mimeOf(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".wasm")) return "application/wasm";
        return "application/octet-stream";
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == SAVE) {
            final String id = saveId;
            final File tmp = saveTmp;
            saveId = null;
            saveTmp = null;
            if (res == RESULT_OK && data != null && data.getData() != null && tmp != null) {
                final Uri out = data.getData();
                new Thread(() -> {
                    boolean ok = copyTo(tmp, out, "w");
                    tmp.delete();
                    jsDone(id, ok ? "saved" : "error");
                }).start();
            } else {
                if (tmp != null) tmp.delete();
                jsDone(id, "cancel");
            }
            return;
        }
        if (req == PICK2) {
            final StringBuilder b = new StringBuilder("[");
            if (res == RESULT_OK && data != null) {
                List<Uri> got = new ArrayList<>();
                if (data.getClipData() != null) {
                    for (int i = 0; i < data.getClipData().getItemCount(); i++) got.add(data.getClipData().getItemAt(i).getUri());
                } else if (data.getData() != null) got.add(data.getData());
                for (Uri u : got) {
                    boolean w = false;
                    try { getContentResolver().takePersistableUriPermission(u, RW); w = true; }
                    catch (Exception e) {
                        try { getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION); } catch (Exception ignored) { }
                    }
                    String id = register(u, w);
                    if (b.length() > 1) b.append(',');
                    b.append(fileJson(id));
                }
            }
            b.append(']');
            web.evaluateJavascript("window.__faPicked&&window.__faPicked(" + b + ")", null);
            return;
        }
        if (req == PICK) {
            if (chooser != null) {
                Uri[] r = null;
                if (res == RESULT_OK && data != null) {
                    if (data.getData() != null) r = new Uri[]{data.getData()};
                    else if (data.getClipData() != null && data.getClipData().getItemCount() > 0)
                        r = new Uri[]{data.getClipData().getItemAt(0).getUri()};
                }
                chooser.onReceiveValue(r);
                chooser = null;
            }
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.goBack?window.goBack():false", v -> {
            if (!"true".equals(v)) MainActivity.super.onBackPressed();
        });
    }

    @Override
    protected void onDestroy() {
        if (tts != null) try { tts.shutdown(); } catch (Exception ignored) { }
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private class Bridge {
        @JavascriptInterface
        public String pending() {
            if (pendingUri == null) return "";
            int n;
            synchronized (pendingList) { n = pendingList.size(); }
            return "{\"name\":" + q(pendingName) + ",\"mime\":" + q(pendingMime)
                    + ",\"writable\":" + (pendingWritable ? "true" : "false") + ",\"id\":" + q(pendingId == null ? "" : pendingId)
                    + ",\"count\":" + n + "}";
        }

        /** Saxlama: begin → chunk(lar) (base64) → commit(mode). mode: saveas | share | overwrite.
         *  Nəticə JS-ə window.__faSaveDone(id, status) ilə gəlir; status: saved|shared|cancel|error. */
        @JavascriptInterface
        public String saveBegin(String name) {
            File d = new File(getCacheDir(), "save");
            d.mkdirs();
            String id = Long.toString(System.nanoTime(), 36);
            File f = new File(d, id + ".part");
            f.delete();
            return id;
        }

        @JavascriptInterface
        public boolean saveChunk(String id, String b64) {
            if (!safeId(id)) return false;
            File f = new File(new File(getCacheDir(), "save"), id + ".part");
            try (OutputStream o = new FileOutputStream(f, true)) {
                o.write(Base64.decode(b64, Base64.DEFAULT));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void saveCommit(final String id, final String name, final String mime, final String mode) {
            if (!safeId(id)) return;
            final File f = new File(new File(getCacheDir(), "save"), id + ".part");
            runOnUiThread(() -> commit(id, f, cleanName(name), mime == null || mime.isEmpty() ? mimeFromName(name) : mime, mode));
        }

        @JavascriptInterface
        public void setLandscape(final boolean on) {
            runOnUiThread(() -> setRequestedOrientation(on ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                    : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED));
        }

        @JavascriptInterface
        public void setImmersive(final boolean on) {
            runOnUiThread(() -> immersive(on));
        }

        @JavascriptInterface
        public void keepScreenOn(final boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        /** Bu açılışda gələn faylların siyahısı (SEND_MULTIPLE): JSON massiv [{id,name,mime,size,writable,uri}] */
        @JavascriptInterface
        public String pendingList() {
            StringBuilder b = new StringBuilder("[");
            synchronized (pendingList) {
                for (String id : pendingList) { if (b.length() > 1) b.append(','); b.append(fileJson(id)); }
                pendingList.clear();
            }
            return b.append(']').toString();
        }

        /** Sistem fayl seçicisi (daimi icazə ilə). Nəticə: window.__faPicked([{id,name,mime,size,writable,uri}]) */
        @JavascriptInterface
        public void pickFile(final boolean multi, final String mime) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime == null || mime.isEmpty() ? "*/*" : mime);
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multi);
                i.addFlags(RW | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                try {
                    startActivityForResult(i, PICK2);
                } catch (ActivityNotFoundException e) {
                    web.evaluateJavascript("window.__faPicked&&window.__faPicked([])", null);
                }
            });
        }

        /** Son fayllar: əvvəl icazə alınmış URI-ni yenidən aç. İcazə yoxdursa "" qaytarır. */
        @JavascriptInterface
        public String openUri(String uri) {
            try {
                Uri u = Uri.parse(uri);
                if (!isPersisted(u)) return "";
                return fileJson(register(u, isPersistedWrite(u)));
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void releaseUri(String uri) {
            try {
                Uri u = Uri.parse(uri);
                for (UriPermission p : getContentResolver().getPersistedUriPermissions())
                    if (p.getUri().equals(u)) getContentResolver().releasePersistableUriPermission(u,
                            (p.isReadPermission() ? Intent.FLAG_GRANT_READ_URI_PERMISSION : 0) | (p.isWritePermission() ? Intent.FLAG_GRANT_WRITE_URI_PERMISSION : 0));
            } catch (Exception ignored) {
            }
        }

        /** Hazırda göstərilən fayl (üstünə yazmaq üçün). Boş → yoxdur. */
        @JavascriptInterface
        public void setCurrent(String id) {
            currentId = id != null && files.containsKey(id) ? id : null;
        }

        @JavascriptInterface
        public boolean isWritable(String id) {
            return id != null && Boolean.TRUE.equals(writable.get(id));
        }

        /** Orijinal faylı birbaşa paylaş (base64 köçürməsiz). ids: vergüllə ayrılmış id-lər. */
        @JavascriptInterface
        public boolean shareFiles(String ids) {
            if (ids == null) return false;
            final ArrayList<Uri> us = new ArrayList<>();
            String mime = null;
            for (String id : ids.split(",")) {
                Uri u = files.get(id.trim());
                if (u == null) continue;
                us.add(u);
                String m = mimeOf(u);
                mime = mime == null ? m : (mime.equals(m) ? mime : (mime.split("/")[0].equals(m.split("/")[0]) ? m.split("/")[0] + "/*" : "*/*"));
            }
            if (us.isEmpty()) return false;
            final String fm = mime;
            runOnUiThread(() -> {
                Intent s = new Intent(us.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE);
                s.setType(fm);
                if (us.size() == 1) s.putExtra(Intent.EXTRA_STREAM, us.get(0));
                else s.putParcelableArrayListExtra(Intent.EXTRA_STREAM, us);
                ClipData cd = ClipData.newRawUri("", us.get(0));
                for (int i = 1; i < us.size(); i++) cd.addItem(new ClipData.Item(us.get(i)));
                s.setClipData(cd);
                s.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try { startActivity(Intent.createChooser(s, "Göndər")); } catch (ActivityNotFoundException ignored) { }
            });
            return true;
        }

        /** Faylı başqa tətbiqdə aç ("Bununla aç"). */
        @JavascriptInterface
        public boolean openWith(String id) {
            final Uri u = files.get(id);
            if (u == null) return false;
            final String m = mimeOf(u);
            runOnUiThread(() -> {
                Intent v = new Intent(Intent.ACTION_VIEW);
                v.setDataAndType(u, m);
                v.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try { startActivity(Intent.createChooser(v, "Bununla aç")); } catch (ActivityNotFoundException ignored) { }
            });
            return true;
        }

        /** Göstərilən səhifəni çap et / PDF kimi saxla (Android çap xidməti). */
        @JavascriptInterface
        public void printPage(final String title) {
            runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                String t = cleanName(title);
                if (pm != null) pm.print(t, web.createPrintDocumentAdapter(t), new PrintAttributes.Builder().build());
            });
        }

        /** Açıq PDF faylını olduğu kimi çap et. */
        @JavascriptInterface
        public boolean printFile(String id) {
            final Uri u = files.get(id);
            if (u == null) return false;
            final String n = cleanName(nameOf(u));
            runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                if (pm != null) pm.print(n, new StreamPrintAdapter(n, null, u), null);
            });
            return true;
        }

        /** Səsli oxuma. lang: "az", "tr", "ru", "en" və s. Hadisələr: window.__faTts(ev, uttId) ev=ready|start|done|error */
        @JavascriptInterface
        public void ttsInit() {
            runOnUiThread(() -> initTts());
        }

        @JavascriptInterface
        public String ttsVoices() {
            if (!ttsReady || tts == null) return "{\"ready\":false,\"langs\":[]}";
            StringBuilder b = new StringBuilder("{\"ready\":true,\"langs\":[");
            String[] cands = {"az", "tr", "ru", "en", "de", "fr", "ar", "fa", "uk", "es"};
            boolean first = true;
            for (String c : cands) {
                int r;
                try { r = tts.isLanguageAvailable(new Locale(c)); } catch (Exception e) { r = TextToSpeech.LANG_NOT_SUPPORTED; }
                if (r >= TextToSpeech.LANG_AVAILABLE) { if (!first) b.append(','); b.append(q(c)); first = false; }
            }
            return b.append("]}").toString();
        }

        @JavascriptInterface
        public boolean tts(String text, String lang, float rate, String uttId, boolean flush) {
            if (!ttsReady || tts == null || text == null) return false;
            try {
                if (lang != null && !lang.isEmpty()) tts.setLanguage(new Locale(lang));
                tts.setSpeechRate(rate <= 0 ? 1f : Math.min(3f, rate));
                String t = text.length() > TextToSpeech.getMaxSpeechInputLength() - 1 ? text.substring(0, TextToSpeech.getMaxSpeechInputLength() - 1) : text;
                return tts.speak(t, flush ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, null, uttId == null ? "u" : uttId) == TextToSpeech.SUCCESS;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void ttsStop() {
            if (tts != null) try { tts.stop(); } catch (Exception ignored) { }
        }
    }

    private void initTts() {
        if (tts != null) { if (ttsReady) ttsEvent("ready", ""); return; }
        tts = new TextToSpeech(this, status -> {
            ttsReady = status == TextToSpeech.SUCCESS;
            ttsEvent(ttsReady ? "ready" : "error", "");
        });
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { ttsEvent("start", id); }
            @Override public void onDone(String id) { ttsEvent("done", id); }
            @Override public void onError(String id) { ttsEvent("error", id); }
        });
    }

    private void ttsEvent(final String ev, final String id) {
        runOnUiThread(() -> web.evaluateJavascript("window.__faTts&&window.__faTts(" + q(ev) + "," + q(id == null ? "" : id) + ")", null));
    }

    private void printPdfFile(final File f, String name, String id) {
        PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
        if (pm == null) { f.delete(); jsDone(id, "error"); return; }
        String n = name.toLowerCase(Locale.ROOT).endsWith(".pdf") ? name : name + ".pdf";
        pm.print(n, new StreamPrintAdapter(n, f, null), null);
        jsDone(id, "shared");
    }

    /** PDF məzmununu (fayl və ya URI) çap xidmətinə ötürür. */
    private class StreamPrintAdapter extends PrintDocumentAdapter {
        private final String name;
        private final File file;
        private final Uri uri;

        StreamPrintAdapter(String name, File file, Uri uri) { this.name = name; this.file = file; this.uri = uri; }

        @Override
        public void onLayout(PrintAttributes o, PrintAttributes n, CancellationSignal c, LayoutResultCallback cb, Bundle extras) {
            if (c.isCanceled()) { cb.onLayoutCancelled(); return; }
            cb.onLayoutFinished(new PrintDocumentInfo.Builder(name).setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), true);
        }

        @Override
        public void onWrite(PageRange[] pages, ParcelFileDescriptor dest, CancellationSignal c, WriteResultCallback cb) {
            try (InputStream in = file != null ? new FileInputStream(file) : getContentResolver().openInputStream(uri);
                 OutputStream out = new FileOutputStream(dest.getFileDescriptor())) {
                if (in == null) throw new java.io.IOException("no input");
                byte[] b = new byte[65536];
                int k;
                while ((k = in.read(b)) > 0) {
                    if (c.isCanceled()) { cb.onWriteCancelled(); return; }
                    out.write(b, 0, k);
                }
                cb.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
            } catch (Exception e) {
                cb.onWriteFailed(e.getMessage());
            }
        }

        @Override
        public void onFinish() { if (file != null) file.delete(); }
    }

    private static boolean safeId(String id) {
        return id != null && id.matches("[a-z0-9]{1,20}");
    }

    private static String cleanName(String n) {
        if (n == null || n.trim().isEmpty()) return "fayl";
        String c = n.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        if (c.startsWith(".")) c = "_" + c;
        if (c.length() > 120) c = c.substring(c.length() - 120);
        return c.isEmpty() ? "fayl" : c;
    }

    private void commit(String id, File f, String name, String mime, String mode) {
        if (!f.exists()) { jsDone(id, "error"); return; }
        if ("print".equals(mode)) {
            printPdfFile(f, name, id);
            return;
        }
        if ("overwrite".equals(mode)) {
            String cid = currentId;
            final Uri u = cid != null ? files.get(cid) : (pendingWritable ? pendingUri : null);
            if (u == null || (cid != null && !Boolean.TRUE.equals(writable.get(cid)))) { f.delete(); jsDone(id, "error"); return; }
            new Thread(() -> { boolean ok = copyTo(f, u, "wt"); f.delete(); jsDone(id, ok ? "saved" : "error"); }).start();
        } else if ("share".equals(mode)) {
            File out = new File(ShareProvider.dir(this), name);
            out.delete();
            if (!f.renameTo(out)) { boolean ok = copyFile(f, out); f.delete(); if (!ok) { jsDone(id, "error"); return; } }
            Uri u = Uri.parse("content://" + ShareProvider.AUTH + "/" + Uri.encode(name));
            Intent s = new Intent(Intent.ACTION_SEND);
            s.setType(mime);
            s.putExtra(Intent.EXTRA_STREAM, u);
            s.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            try {
                startActivity(Intent.createChooser(s, "Paylaş"));
                jsDone(id, "shared");
            } catch (ActivityNotFoundException e) {
                jsDone(id, "error");
            }
        } else {
            if (saveTmp != null) saveTmp.delete();
            if (saveId != null) jsDone(saveId, "cancel");
            saveTmp = f;
            saveId = id;
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType(mime);
            i.putExtra(Intent.EXTRA_TITLE, name);
            try {
                startActivityForResult(i, SAVE);
            } catch (ActivityNotFoundException e) {
                saveTmp = null; saveId = null; f.delete();
                jsDone(id, "error");
            }
        }
    }

    private boolean copyTo(File src, Uri dst, String mode) {
        try (InputStream in = new FileInputStream(src);
             OutputStream out = getContentResolver().openOutputStream(dst, mode)) {
            if (out == null) return false;
            byte[] b = new byte[65536];
            int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private static boolean copyFile(File a, File b) {
        try (InputStream in = new FileInputStream(a); OutputStream out = new FileOutputStream(b)) {
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private void jsDone(final String id, final String status) {
        if (id == null) return;
        runOnUiThread(() -> web.evaluateJavascript("window.__faSaveDone&&window.__faSaveDone(" + q(id) + "," + q(status) + ")", null));
    }

    private boolean immersiveOn = false;

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && immersiveOn) immersive(true);
    }

    @SuppressWarnings("deprecation")
    private void immersive(boolean on) {
        immersiveOn = on;
        View d = getWindow().getDecorView();
        if (on) {
            d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } else {
            d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
    }

    static String mimeFromName(String n) {
        String e = n.lastIndexOf('.') >= 0 ? n.substring(n.lastIndexOf('.') + 1).toLowerCase() : "";
        switch (e) {
            case "docx": return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            case "xlsx": return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            case "pptx": return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
            case "pdf": return "application/pdf";
            case "txt": return "text/plain";
            case "csv": return "text/csv";
            case "json": return "application/json";
            case "html": case "htm": return "text/html";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "zip": return "application/zip";
            default:
                String m = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(e);
                return m == null ? "application/octet-stream" : m;
        }
    }

    private static String q(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('"').toString();
    }
}
