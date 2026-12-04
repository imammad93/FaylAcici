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
import android.os.Parcelable;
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
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String HOST = "app.local";
    private static final int PICK = 41;
    private static final int SAVE = 42;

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
        Uri u = null;
        String a = in.getAction();
        if (Intent.ACTION_VIEW.equals(a) || Intent.ACTION_EDIT.equals(a)) {
            u = in.getData();
        } else if (Intent.ACTION_SEND.equals(a)) {
            Parcelable p = in.getParcelableExtra(Intent.EXTRA_STREAM);
            if (p instanceof Uri) u = (Uri) p;
        }
        if (u == null) return false;
        String name = null;
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) name = c.getString(0);
        } catch (Exception ignored) {
        }
        if (name == null) name = u.getLastPathSegment();
        if (name == null) name = "fayl";
        String mime = in.getType();
        if (mime == null) {
            try {
                mime = getContentResolver().getType(u);
            } catch (Exception ignored) {
            }
        }
        boolean w = (in.getFlags() & Intent.FLAG_GRANT_WRITE_URI_PERMISSION) != 0
                || checkCallingOrSelfUriPermission(u, Intent.FLAG_GRANT_WRITE_URI_PERMISSION) == PackageManager.PERMISSION_GRANTED;
        pendingName = name;
        pendingMime = mime == null ? "" : mime;
        pendingWritable = w && "content".equals(u.getScheme());
        pendingUri = u;
        return true;
    }

    private WebResourceResponse serve(Uri u) {
        if (!HOST.equals(u.getHost())) return null;
        String path = u.getPath();
        if (path == null || path.equals("/")) path = "/index.html";
        try {
            if (path.equals("/__file")) {
                Uri p = pendingUri;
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
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private class Bridge {
        @JavascriptInterface
        public String pending() {
            if (pendingUri == null) return "";
            return "{\"name\":" + q(pendingName) + ",\"mime\":" + q(pendingMime)
                    + ",\"writable\":" + (pendingWritable ? "true" : "false") + "}";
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
        if ("overwrite".equals(mode)) {
            final Uri u = pendingUri;
            if (u == null || !pendingWritable) { f.delete(); jsDone(id, "error"); return; }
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
