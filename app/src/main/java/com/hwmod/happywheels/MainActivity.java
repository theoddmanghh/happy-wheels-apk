package com.hwmod.happywheels;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Happy Wheels for Android: a WebView that pretends to be the Electron app.
 * Requests to https://totaljerkface.com/__hw_app__/... are answered from the APK's assets
 * (the game's own web files). Every other request goes to the real internet as normal, from the
 * same origin, so the level browser and cookies behave like the desktop game.
 */
public class MainActivity extends Activity {
    private static final String HOST = "totaljerkface.com";
    private static final String PREFIX = "/__hw_app__/";
    private static final String START_URL = "https://" + HOST + PREFIX + "index.html";

    private WebView web;
    private String shim = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        try {
            shim = new String(readAll(getAssets().open("shim.js")), StandardCharsets.UTF_8);
        } catch (IOException e) {
            shim = "";
        }

        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " HappyWheelsAndroid/1.0");

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(web, true);

        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                String host = u.getHost();
                String path = u.getPath();
                if (host != null && path != null && "GET".equalsIgnoreCase(request.getMethod())
                        && (host.equals(HOST) || host.equals("www." + HOST)) && path.startsWith(PREFIX)) {
                    return serveAsset(path.substring(PREFIX.length()));
                }
                return null; // everything else: real network
            }
        });

        web.loadUrl(START_URL);
    }

    private WebResourceResponse serveAsset(String rel) {
        if (rel.isEmpty()) rel = "index.html";
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Cache-Control", "no-cache");
        try {
            if (rel.equals("index.html")) {
                String html = new String(readAll(getAssets().open("index.html")), StandardCharsets.UTF_8);
                html = html.replaceFirst("(?i)<head>", "<head><script>" + java.util.regex.Matcher.quoteReplacement(shim) + "</script>");
                return new WebResourceResponse("text/html", "UTF-8", 200, "OK", headers,
                        new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8)));
            }
            if (rel.contains("..")) throw new FileNotFoundException(rel);
            InputStream in = getAssets().open("www/" + rel);
            return new WebResourceResponse(mime(rel), null, 200, "OK", headers, in);
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", headers,
                    new ByteArrayInputStream("not found".getBytes(StandardCharsets.UTF_8)));
        }
    }

    private static String mime(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        if (n.endsWith(".js")) return "application/javascript";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".html")) return "text/html";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        if (n.endsWith(".ogg")) return "audio/ogg";
        if (n.endsWith(".mp3")) return "audio/mpeg";
        if (n.endsWith(".wasm")) return "application/wasm";
        if (n.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    private static byte[] readAll(InputStream in) throws IOException {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int r;
            while ((r = in.read(buf)) > 0) out.write(buf, 0, r);
            return out.toByteArray();
        } finally {
            in.close();
        }
    }

    /** Called from the page's hwNative shim. */
    public class Bridge {
        @JavascriptInterface
        public void exit() {
            runOnUiThread(new Runnable() { public void run() { finish(); } });
        }
    }

    @Override
    public void onBackPressed() {
        // Back = Escape key inside the game (pause / leave menus). Back twice quickly from the title screen is handled by the game's own Exit button.
        if (web != null) web.evaluateJavascript("window.__hwKey && window.__hwKey('Escape')", null);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); CookieManager.getInstance().flush(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
