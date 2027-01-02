package ru.dmbtimer.app;

import android.graphics.Color;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.Gravity;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.widget.FrameLayout;

import androidx.annotation.Nullable;
import androidx.core.view.WindowInsetsCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.yandex.mobile.ads.banner.BannerAdEventListener;
import com.yandex.mobile.ads.banner.BannerAdSize;
import com.yandex.mobile.ads.banner.BannerAdView;
import com.yandex.mobile.ads.common.AdRequest;
import com.yandex.mobile.ads.common.AdRequestError;
import com.yandex.mobile.ads.common.ImpressionData;
import com.yandex.mobile.ads.common.YandexAds;

/**
 * Реклама: нативный баннер Yandex Mobile Ads внизу экрана.
 *
 * Медиация настроена на стороне Яндекс.Рекламы: SDK сам выбирает, чей креатив
 * показать (Яндекс РСЯ или VK Ads / myTarget) — в приложении нужна одна интеграция.
 *
 * Баннер накладывается поверх WebView у нижней кромки экрана. Чтобы он не
 * перекрывал интерфейс, плагин возвращает в JS высоту баннера (в пикселях) —
 * веб-часть приподнимает свой нижний док на эту высоту (см. src/App.tsx).
 */
@CapacitorPlugin(name = "YandexAds")
public class YandexAdsPlugin extends Plugin {

    private static final String TAG = "YandexAds";
    private static final String DEMO_BANNER = "demo-banner-yandex";

    private BannerAdView bannerAd;
    private boolean sdkInitialized = false;

    private void ensureInitialized() {
        if (sdkInitialized) return;
        sdkInitialized = true;
        try {
            // По умолчанию SDK инициализируется сам, но с медиацией лучше
            // дождаться инициализации до запроса баннера.
            YandexAds.initialize(getContext(), () -> Log.d(TAG, "Yandex Ads SDK initialized"));
        } catch (Exception e) {
            Log.w(TAG, "YandexAds.initialize error", e);
        }
    }

    @PluginMethod
    public void showBanner(final PluginCall call) {
        final String adUnitId = call.getString("adUnitId", DEMO_BANNER);
        final String position = call.getString("position", "bottom");

        getActivity().runOnUiThread(() -> {
            ensureInitialized();
            removeBanner();

            final BannerAdView ad = new BannerAdView(getActivity());
            ad.setBackgroundColor(Color.TRANSPARENT);

            final boolean[] answered = { false };
            ad.setBannerAdEventListener(new BannerAdEventListener() {
                @Override
                public void onAdLoaded() {
                    // Высоту можно узнать только после раскладки вью.
                    ad.post(() -> {
                        if (answered[0]) return;
                        answered[0] = true;
                        JSObject ret = new JSObject();
                        ret.put("height", bannerHeightPx(ad));
                        ret.put("loaded", true);
                        call.resolve(ret);
                    });
                }

                @Override
                public void onAdFailedToLoad(@Nullable AdRequestError error) {
                    Log.w(TAG, "banner failed: " + (error != null ? error.getDescription() : "unknown"));
                    removeBanner();
                    if (answered[0]) return;
                    answered[0] = true;
                    JSObject ret = new JSObject();
                    ret.put("height", 0);
                    ret.put("loaded", false);
                    call.resolve(ret);
                }

                @Override
                public void onAdClicked() {
                    // клик по баннеру
                }

                @Override
                public void onImpression(@Nullable ImpressionData impressionData) {
                    // показ зарегистрирован
                }
            });

            ad.setAdSize(BannerAdSize.sticky(getActivity(), adWidthDp()));
            bannerAd = ad;
            addToRoot(ad, position);

            // Идентификатор блока в 8.x передаётся в AdRequest, а не во вью.
            ad.loadAd(new AdRequest.Builder(adUnitId).build());
        });
    }

    @PluginMethod
    public void hideBanner(final PluginCall call) {
        getActivity().runOnUiThread(() -> {
            removeBanner();
            call.resolve();
        });
    }

    /** Ширина доступного места в dp — по ней SDK подбирает высоту sticky-баннера. */
    private int adWidthDp() {
        DisplayMetrics dm = getActivity().getResources().getDisplayMetrics();
        int px = 0;
        ViewGroup root = getActivity().findViewById(android.R.id.content);
        if (root != null) px = root.getWidth();
        if (px == 0) px = dm.widthPixels;
        return Math.round(px / dm.density);
    }

    /** Высота баннера с учётом отступа под системную навигацию (жесты). */
    private int bannerHeightPx(BannerAdView ad) {
        int h = ad.getHeight();
        if (h <= 0) {
            DisplayMetrics dm = getActivity().getResources().getDisplayMetrics();
            h = Math.round(50 * dm.density);
        }
        return h + bottomInsetPx();
    }

    private int bottomInsetPx() {
        try {
            WindowInsets insets = getActivity().getWindow().getDecorView().getRootWindowInsets();
            if (insets == null) return 0;
            WindowInsetsCompat compat = WindowInsetsCompat.toWindowInsetsCompat(insets);
            return compat.getInsets(WindowInsetsCompat.Type.systemBars()).bottom;
        } catch (Exception e) {
            return 0;
        }
    }

    private void addToRoot(BannerAdView ad, String position) {
        ViewGroup root = getActivity().findViewById(android.R.id.content);
        if (root == null) return;
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        lp.gravity = "top".equals(position) ? Gravity.TOP : Gravity.BOTTOM;
        lp.bottomMargin = bottomInsetPx();
        root.addView(ad, lp);
    }

    private void removeBanner() {
        if (bannerAd == null) return;
        try {
            ViewGroup parent = (ViewGroup) bannerAd.getParent();
            if (parent != null) parent.removeView(bannerAd);
            bannerAd.destroy();
        } catch (Exception e) {
            Log.w(TAG, "removeBanner error", e);
        }
        bannerAd = null;
    }

    @Override
    protected void handleOnDestroy() {
        removeBanner();
        super.handleOnDestroy();
    }
}
