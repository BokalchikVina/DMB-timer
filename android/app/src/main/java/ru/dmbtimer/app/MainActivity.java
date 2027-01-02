package ru.dmbtimer.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Локальные Capacitor-плагины: автообновления RuStore и реклама Yandex.
        registerPlugin(RuStoreUpdatePlugin.class);
        registerPlugin(YandexAdsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
