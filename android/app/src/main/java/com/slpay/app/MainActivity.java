package com.slpay.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/* Shows the SL Pay website, and gives it the phone features a plain WebView leaves out:
   photo upload and camera, the QR scanner, the dialer, sharing and saving pictures, the back button. */
public class MainActivity extends Activity {
    private static final String HOST = "slpay.vercel.app";
    private static final String HOME = "https://" + HOST + "/";
    private static final int PICK_FILE = 1, CAMERA_FOR_FILE = 2, CAMERA_FOR_SCAN = 3;

    private WebView webView;
    private ValueCallback<Uri[]> fileCallback;
    private WebChromeClient.FileChooserParams fileParams;
    private PermissionRequest scanRequest;
    private Uri photoUri;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#032a24"));
        webView = new WebView(this);
        root.addView(webView);
        setContentView(root);

        // Android 11 and newer: keep the page clear of the status bar, navigation bar and keyboard.
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        // Only SL Pay pages ever load in this WebView (see shouldOverrideUrlLoading), so only they reach this.
        webView.addJavascriptInterface(new Bridge(), "SLPayAndroid");
        webView.setWebViewClient(new Pages());
        webView.setWebChromeClient(new Features());
        webView.loadUrl(HOME);
    }

    private class Pages extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if ("https".equals(url.getScheme()) && HOST.equals(url.getHost())) return false;
            // tel:, mailto:, WhatsApp, downloads and other websites open in the phone's own apps
            open(new Intent("tel".equals(url.getScheme()) ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, url));
            return true;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (!request.isForMainFrame()) return;
            view.loadDataWithBaseURL(null,
                    "<meta name=viewport content='width=device-width'>"
                    + "<body style='background:#032a24;color:#fff;font-family:sans-serif;text-align:center;padding:30% 24px'>"
                    + "<h2>No connection</h2><p>Check your internet and try again.</p>"
                    + "<p><a style='color:#12e6a0;font-size:20px' href='" + HOME + "'>Try again</a></p>",
                    "text/html", "utf-8", null);
        }
    }

    private class Features extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            fileParams = params;
            if (allowedCamera()) chooseFile();
            else requestPermissions(new String[]{Manifest.permission.CAMERA}, CAMERA_FOR_FILE);
            return true;
        }

        @Override
        public void onPermissionRequest(PermissionRequest request) {
            runOnUiThread(() -> {
                boolean video = false;
                for (String r : request.getResources()) video |= PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r);
                if (!video || !HOST.equals(request.getOrigin().getHost())) { request.deny(); return; }
                if (allowedCamera()) grantCamera(request);
                else {
                    scanRequest = request;
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, CAMERA_FOR_SCAN);
                }
            });
        }
    }

    private boolean allowedCamera() {
        return checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
    }

    private void grantCamera(PermissionRequest request) {
        request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        if (code == CAMERA_FOR_FILE) chooseFile();   // without the camera, pictures can still be picked
        if (code == CAMERA_FOR_SCAN && scanRequest != null) {
            if (allowedCamera()) grantCamera(scanRequest);
            else scanRequest.deny();
            scanRequest = null;
        }
    }

    private void chooseFile() {
        if (fileCallback == null) return;
        Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
        Intent chooser = Intent.createChooser(pick, "Add a photo");
        photoUri = null;
        if (allowedCamera()) {
            try {
                File photo = File.createTempFile("photo", ".jpg", shared());
                photoUri = FileProvider.getUriForFile(this, getPackageName() + ".files", photo);
                Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                        .putExtra(MediaStore.EXTRA_OUTPUT, photoUri)
                        .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                camera.setClipData(ClipData.newRawUri("", photoUri));
                // the ID photo and selfie fields ask for the camera directly
                if (fileParams != null && fileParams.isCaptureEnabled()) chooser = camera;
                else chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera});
            } catch (IOException e) {
                photoUri = null;
            }
        }
        try {
            startActivityForResult(chooser, PICK_FILE);
        } catch (ActivityNotFoundException e) {
            fileCallback.onReceiveValue(null);
            fileCallback = null;
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (code != PICK_FILE || fileCallback == null) return;
        Uri[] chosen = null;
        if (result == RESULT_OK) {
            if (data != null && data.getData() != null) chosen = new Uri[]{data.getData()};
            else if (photoUri != null) chosen = new Uri[]{photoUri};
        }
        fileCallback.onReceiveValue(chosen);
        fileCallback = null;
    }

    /* Private folder for camera photos and shared pictures. Old files are removed each time. */
    private File shared() {
        File dir = new File(getCacheDir(), "shared");
        dir.mkdirs();
        File[] old = dir.listFiles();
        if (old != null) for (File f : old)
            if (System.currentTimeMillis() - f.lastModified() > 3600000L) f.delete();
        return dir;
    }

    private void open(Intent intent) {
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "No app on this phone can open that.", Toast.LENGTH_SHORT).show();
        }
    }

    private class Bridge {
        /* lets the website tell whether this installed app is out of date */
        @JavascriptInterface
        public int appVersion() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            } catch (PackageManager.NameNotFoundException e) {
                return 0;
            }
        }

        @JavascriptInterface
        public void shareText(String text) {
            runOnUiThread(() -> open(Intent.createChooser(
                    new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Share")));
        }

        @JavascriptInterface
        public void shareImage(String base64, String name) {
            try {
                File file = new File(shared(), name.replaceAll("[^A-Za-z0-9._-]", "_"));
                try (FileOutputStream out = new FileOutputStream(file)) {
                    out.write(Base64.decode(base64, Base64.DEFAULT));
                }
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", file);
                Intent send = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, uri)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                send.setClipData(ClipData.newRawUri("", uri));
                runOnUiThread(() -> open(Intent.createChooser(send, "Share or save")));
            } catch (IOException | IllegalArgumentException e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Could not share the picture.",
                        Toast.LENGTH_SHORT).show());
            }
        }
    }

    /* Back closes the open screen inside SL Pay first, and leaves the app only from the first screen. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        webView.evaluateJavascript("window.slpBack ? window.slpBack() : false", handled -> {
            if ("true".equals(handled)) return;
            if (webView.canGoBack()) webView.goBack();
            else finish();
        });
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
