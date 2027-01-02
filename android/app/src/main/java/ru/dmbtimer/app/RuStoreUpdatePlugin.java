package ru.dmbtimer.app;

import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import ru.rustore.sdk.appupdate.listener.InstallStateUpdateListener;
import ru.rustore.sdk.appupdate.manager.RuStoreAppUpdateManager;
import ru.rustore.sdk.appupdate.manager.factory.RuStoreAppUpdateManagerFactory;
import ru.rustore.sdk.appupdate.model.AppUpdateInfo;
import ru.rustore.sdk.appupdate.model.AppUpdateOptions;
import ru.rustore.sdk.appupdate.model.AppUpdateType;
import ru.rustore.sdk.appupdate.model.InstallStatus;
import ru.rustore.sdk.appupdate.model.UpdateAvailability;

/**
 * Автообновления через RuStore In-App Update SDK.
 *
 * Логика:
 *  1. Тихо спрашиваем RuStore, есть ли новая версия (getUpdateInfo).
 *  2. Если есть — запускаем сценарий обновления (startUpdate).
 *
 * Важно: обновляемся изнутри ТОЛЬКО если приложение установлено из RuStore.
 * APK, скачанный с GitHub или сайта, обновлять через RuStore нельзя —
 * подписи разные, пользователь увидит ошибку. Такие сборки продолжают
 * обновляться по старой схеме (GitHub Releases), см. src/lib/updates.ts.
 */
@CapacitorPlugin(name = "RuStoreUpdate")
public class RuStoreUpdatePlugin extends Plugin {

    private static final String TAG = "RuStoreUpdate";
    private static final String RUSTORE_PACKAGE = "ru.vk.store";

    private RuStoreAppUpdateManager manager;
    private InstallStateUpdateListener installListener;

    private RuStoreAppUpdateManager manager() {
        if (manager == null) {
            manager = RuStoreAppUpdateManagerFactory.INSTANCE.create(getContext());
        }
        return manager;
    }

    /** Приложение установлено из RuStore? Иначе сценарий обновления не имеет смысла. */
    private boolean installedFromRuStore() {
        try {
            String installer = getContext().getPackageManager()
                .getInstallerPackageName(getContext().getPackageName());
            return RUSTORE_PACKAGE.equals(installer);
        } catch (Exception e) {
            Log.w(TAG, "installer lookup failed", e);
            return false;
        }
    }

    private JSObject baseResult() {
        JSObject ret = new JSObject();
        ret.put("available", false);
        ret.put("fromRuStore", installedFromRuStore());
        return ret;
    }

    @PluginMethod
    public void getUpdateInfo(final PluginCall call) {
        if (!installedFromRuStore()) {
            call.resolve(baseResult());
            return;
        }
        try {
            manager().getAppUpdateInfo()
                .addOnSuccessListener(info -> call.resolve(toJs(info)))
                .addOnFailureListener(e -> {
                    // Типовые ошибки: RuStore не установлен/устарел/нет авторизации.
                    // Пользователю их не показываем — просто «обновления нет».
                    Log.w(TAG, "getAppUpdateInfo error", e);
                    call.resolve(baseResult());
                });
        } catch (Exception e) {
            Log.w(TAG, "getAppUpdateInfo threw", e);
            call.resolve(baseResult());
        }
    }

    private JSObject toJs(AppUpdateInfo info) {
        JSObject ret = baseResult();
        boolean available = info.getUpdateAvailability() == UpdateAvailability.UPDATE_AVAILABLE;
        ret.put("available", available);
        ret.put("updateAvailability", info.getUpdateAvailability());
        ret.put("installStatus", info.getInstallStatus());
        return ret;
    }

    @PluginMethod
    public void startUpdate(final PluginCall call) {
        final String type = call.getString("type", "immediate");
        final int updateType = "silent".equals(type)
            ? AppUpdateType.SILENT
            : "flexible".equals(type) ? AppUpdateType.FLEXIBLE : AppUpdateType.IMMEDIATE;

        if (!installedFromRuStore()) {
            call.reject("not_from_rustore");
            return;
        }

        getActivity().runOnUiThread(() -> {
            try {
                manager().getAppUpdateInfo()
                    .addOnSuccessListener(info -> {
                        if (info.getUpdateAvailability() != UpdateAvailability.UPDATE_AVAILABLE) {
                            call.reject("update_not_available");
                            return;
                        }
                        registerInstallListener();
                        manager()
                            .startUpdateFlow(info, new AppUpdateOptions.Builder().appUpdateType(updateType).build())
                            .addOnSuccessListener(resultCode -> {
                                JSObject ret = new JSObject();
                                ret.put("started", true);
                                ret.put("resultCode", resultCode);
                                call.resolve(ret);
                            })
                            .addOnFailureListener(e -> {
                                Log.w(TAG, "startUpdateFlow error", e);
                                call.reject(String.valueOf(e.getMessage()));
                            });
                    })
                    .addOnFailureListener(e -> {
                        Log.w(TAG, "getAppUpdateInfo error", e);
                        call.reject(String.valueOf(e.getMessage()));
                    });
            } catch (Exception e) {
                Log.w(TAG, "startUpdate threw", e);
                call.reject(String.valueOf(e.getMessage()));
            }
        });
    }

    /** Для silent-сценария: когда файл скачан — сразу ставим обновление. */
    private void registerInstallListener() {
        if (installListener != null) return;
        installListener = state -> {
            if (state.getInstallStatus() == InstallStatus.DOWNLOADED) {
                notifyListeners("updateDownloaded", new JSObject());
            }
        };
        manager().registerListener(installListener);
    }

    @Override
    protected void handleOnDestroy() {
        try {
            if (manager != null && installListener != null) {
                manager.unregisterListener(installListener);
            }
        } catch (Exception e) {
            Log.w(TAG, "unregisterListener error", e);
        }
        installListener = null;
        manager = null;
        super.handleOnDestroy();
    }
}
