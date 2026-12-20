package com.azim14833.yildizharitasi;

import android.animation.ObjectAnimator;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ClipDrawable;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.LayerDrawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Yıldız Haritası — siteyi tam ekran, yerel bir uygulama gibi açar.
 * Çevrimiçiyken canlı siteyi (panelde yapılan değişiklikler anında görünür),
 * çevrimdışıyken uygulamaya gömülü kopyayı gösterir.
 */
public class MainActivity extends Activity {

    private static final String SITE = "https://azim14833.github.io/YildizHaritasi/";
    private static final String HOST = "azim14833.github.io";
    private static final String YOL = "/YildizHaritasi";
    private static final String YEREL = "file:///android_asset/site/index.html";
    private static final int DOSYA_SEC = 41;

    private static final int INK = Color.parseColor("#070B1A");
    private static final int GOLD = Color.parseColor("#D6B87A");
    private static final int CREAM = Color.parseColor("#F2E9D8");

    private WebView web;
    private FrameLayout kok;
    private View acilis;
    private ProgressBar cubuk;
    private View tamEkranGorunum;
    private WebChromeClient.CustomViewCallback tamEkranGeri;
    private ValueCallback<Uri[]> dosyaGeri;
    private boolean yerelModda = false;
    private boolean acilisKalkti = false;
    private long baslangic;

    @Override
    protected void onCreate(Bundle kayit) {
        setTheme(R.style.Theme_Yildiz);
        super.onCreate(kayit);
        baslangic = System.currentTimeMillis();

        Window w = getWindow();
        w.setStatusBarColor(INK);
        w.setNavigationBarColor(INK);
        w.setBackgroundDrawable(new ColorDrawable(INK));

        kok = new FrameLayout(this);
        kok.setBackgroundColor(INK);

        web = new WebView(this);
        web.setBackgroundColor(INK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        kok.addView(web, new FrameLayout.LayoutParams(-1, -1));

        cubuk = yuklemeCubugu();
        FrameLayout.LayoutParams cp = new FrameLayout.LayoutParams(-1, dp(2));
        cp.gravity = Gravity.TOP;
        kok.addView(cubuk, cp);

        acilis = acilisEkrani();
        kok.addView(acilis, new FrameLayout.LayoutParams(-1, -1));

        setContentView(kok);
        webAyarla();

        if (kayit != null) {
            web.restoreState(kayit);
            acilisiKaldir(0);
        } else {
            Uri gelen = getIntent() != null ? getIntent().getData() : null;
            if (gelen != null && HOST.equals(gelen.getHost())) web.loadUrl(gelen.toString());
            else if (cevrimici()) web.loadUrl(SITE + "?kaynak=apk");
            else yerelAc(false);
        }

        /* Sayfa hiç yanıt vermezse açılış ekranı sonsuza kadar kalmasın */
        new Handler(Looper.getMainLooper()).postDelayed(() -> acilisiKaldir(0), 4000);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        Uri gelen = intent.getData();
        if (gelen != null && HOST.equals(gelen.getHost())) web.loadUrl(gelen.toString());
    }

    private void webAyarla() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " YildizHaritasiApp/" + BuildConfigSurum());

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return yonlendir(r.getUrl());
            }

            @Override
            public void onPageStarted(WebView v, String url, android.graphics.Bitmap f) {
                cubuk.setVisibility(View.VISIBLE);
                cubuk.setProgress(8);
            }

            @Override
            public void onPageCommitVisible(WebView v, String url) {
                /* Sayfa ekrana çizildi: yazı tiplerini beklemeden açılış ekranını kaldır */
                long gecen = System.currentTimeMillis() - baslangic;
                acilisiKaldir(Math.max(0, 700 - gecen));
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                cubuk.setProgress(100);
                cubuk.postDelayed(() -> cubuk.setVisibility(View.GONE), 250);
                long gecen = System.currentTimeMillis() - baslangic;
                acilisiKaldir(Math.max(0, 900 - gecen));
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame() && !yerelModda) yerelAc(true);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView v, int yuzde) {
                cubuk.setProgress(Math.max(8, yuzde));
            }

            @Override
            public void onShowCustomView(View gorunum, CustomViewCallback geri) {
                if (tamEkranGorunum != null) {
                    geri.onCustomViewHidden();
                    return;
                }
                tamEkranGorunum = gorunum;
                tamEkranGeri = geri;
                kok.addView(gorunum, new FrameLayout.LayoutParams(-1, -1));
                tamEkran(true);
            }

            @Override
            public void onHideCustomView() {
                tamEkrandanCik();
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> geri, FileChooserParams p) {
                if (dosyaGeri != null) dosyaGeri.onReceiveValue(null);
                dosyaGeri = geri;
                try {
                    Intent i = p.createIntent();
                    if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    }
                    startActivityForResult(Intent.createChooser(i, "Dosya seç"), DOSYA_SEC);
                    return true;
                } catch (ActivityNotFoundException ex) {
                    dosyaGeri = null;
                    Toast.makeText(MainActivity.this, "Dosya seçici açılamadı", Toast.LENGTH_SHORT).show();
                    return false;
                }
            }
        });

        web.setDownloadListener((url, ua, cd, mime, uzunluk) -> disariAc(Uri.parse(url)));
    }

    /** Site içi bağlantılar uygulamada, diğerleri ilgili uygulamada açılır. */
    private boolean yonlendir(Uri u) {
        String sema = u.getScheme() == null ? "" : u.getScheme();
        if ("file".equals(sema)) {
            String yol = u.getPath() == null ? "" : u.getPath();
            /* Çevrimdışı kopyada yönetim paneli yok: canlı panele git */
            if (yol.contains("/site/admin")) {
                if (cevrimici()) {
                    yerelModda = false;
                    web.loadUrl(SITE + "admin/");
                } else {
                    Toast.makeText(this, "Yönetim paneli için internet gerekli", Toast.LENGTH_SHORT).show();
                }
                return true;
            }
            return false;
        }
        if (("https".equals(sema) || "http".equals(sema)) && HOST.equals(u.getHost())
                && u.getPath() != null && u.getPath().startsWith(YOL)) {
            return false;
        }
        disariAc(u);
        return true;
    }

    private void disariAc(Uri u) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, u);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "Bu bağlantıyı açacak uygulama yok", Toast.LENGTH_SHORT).show();
        }
    }

    private void yerelAc(boolean bildir) {
        yerelModda = true;
        web.loadUrl(YEREL);
        if (bildir) {
            Toast.makeText(this, "İnternet yok · çevrimdışı kopya açıldı", Toast.LENGTH_LONG).show();
        }
    }

    private boolean cevrimici() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            Network n = cm.getActiveNetwork();
            if (n == null) return false;
            NetworkCapabilities c = cm.getNetworkCapabilities(n);
            return c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception e) {
            return true;
        }
    }

    /* ---------- görünüm ---------- */

    private View acilisEkrani() {
        FrameLayout f = new FrameLayout(this);
        GradientDrawable g = new GradientDrawable();
        g.setGradientType(GradientDrawable.RADIAL_GRADIENT);
        g.setColors(new int[]{Color.parseColor("#1B2757"), Color.parseColor("#0D1534"), Color.parseColor("#060A18")});
        g.setGradientCenter(0.5f, 0.38f);
        g.setGradientRadius(getResources().getDisplayMetrics().heightPixels * 0.75f);
        f.setBackground(g);
        f.setClickable(true);

        LinearLayout ic = new LinearLayout(this);
        ic.setOrientation(LinearLayout.VERTICAL);
        ic.setGravity(Gravity.CENTER_HORIZONTAL);

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.logo_mark);
        ic.addView(logo, new LinearLayout.LayoutParams(dp(180), dp(180)));

        TextView ad = new TextView(this);
        ad.setText("Yıldız Haritası");
        ad.setTextColor(CREAM);
        ad.setTextSize(30);
        ad.setTypeface(Typeface.create(Typeface.SERIF, Typeface.NORMAL));
        ad.setLetterSpacing(0.02f);
        LinearLayout.LayoutParams ap = new LinearLayout.LayoutParams(-2, -2);
        ap.topMargin = dp(18);
        ic.addView(ad, ap);

        TextView alt = new TextView(this);
        alt.setText("KENDİ GÖKYÜZÜNÜ OKU");
        alt.setTextColor(GOLD);
        alt.setTextSize(11);
        alt.setLetterSpacing(0.28f);
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(-2, -2);
        bp.topMargin = dp(10);
        ic.addView(alt, bp);

        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-2, -2);
        lp.gravity = Gravity.CENTER;
        f.addView(ic, lp);

        /* hafif nefes alan logo */
        ObjectAnimator a = ObjectAnimator.ofFloat(logo, "rotation", 0f, 360f);
        a.setDuration(60000);
        a.setRepeatCount(ObjectAnimator.INFINITE);
        a.start();
        ic.setAlpha(0f);
        ic.setTranslationY(dp(10));
        ic.animate().alpha(1f).translationY(0).setDuration(600).start();
        return f;
    }

    private void acilisiKaldir(long gecikme) {
        if (acilisKalkti || acilis == null) return;
        acilisKalkti = true;
        acilis.postDelayed(() -> acilis.animate().alpha(0f).setDuration(450)
                .withEndAction(() -> {
                    acilis.setVisibility(View.GONE);
                    kok.removeView(acilis);
                }).start(), gecikme);
    }

    private ProgressBar yuklemeCubugu() {
        ProgressBar p = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        p.setMax(100);
        GradientDrawable arka = new GradientDrawable();
        arka.setColor(Color.TRANSPARENT);
        GradientDrawable on = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{GOLD, Color.parseColor("#F7E3B2")});
        ClipDrawable kirp = new ClipDrawable(on, Gravity.START, ClipDrawable.HORIZONTAL);
        LayerDrawable ld = new LayerDrawable(new android.graphics.drawable.Drawable[]{arka, kirp});
        ld.setId(0, android.R.id.background);
        ld.setId(1, android.R.id.progress);
        p.setProgressDrawable(ld);
        p.setVisibility(View.GONE);
        return p;
    }

    private void tamEkran(boolean ac) {
        View d = getWindow().getDecorView();
        if (ac) {
            d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } else {
            d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
    }

    private void tamEkrandanCik() {
        if (tamEkranGorunum == null) return;
        kok.removeView(tamEkranGorunum);
        tamEkranGorunum = null;
        tamEkran(false);
        if (tamEkranGeri != null) tamEkranGeri.onCustomViewHidden();
        tamEkranGeri = null;
    }

    /* ---------- yaşam döngüsü ---------- */

    @Override
    protected void onActivityResult(int istek, int sonuc, Intent veri) {
        if (istek == DOSYA_SEC && dosyaGeri != null) {
            Uri[] secilen = null;
            if (sonuc == RESULT_OK && veri != null) {
                if (veri.getClipData() != null) {
                    int n = veri.getClipData().getItemCount();
                    secilen = new Uri[n];
                    for (int i = 0; i < n; i++) secilen[i] = veri.getClipData().getItemAt(i).getUri();
                } else if (veri.getData() != null) {
                    secilen = new Uri[]{veri.getData()};
                }
            }
            dosyaGeri.onReceiveValue(secilen);
            dosyaGeri = null;
            return;
        }
        super.onActivityResult(istek, sonuc, veri);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (tamEkranGorunum != null) {
            tamEkrandanCik();
        } else if (web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle d) {
        super.onSaveInstanceState(d);
        web.saveState(d);
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            ((ViewGroup) web.getParent()).removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }

    private String BuildConfigSurum() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "1";
        }
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
