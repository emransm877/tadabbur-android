package app.tadabbur.mushaf;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "AppUpdater", permissions = @Permission(alias = "updateNotifications", strings = { Manifest.permission.POST_NOTIFICATIONS }))
public final class AppUpdaterPlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private AppUpdateManager updater;
    @Override public void load() {
        updater = AppUpdateManager.get(getContext()); updater.schedule();
        updater.setReleaseListener(() -> notifyListeners("releaseStateChange", new JSObject()));
        AppUpdatePush push = AppUpdatePush.get(getContext());
        push.setListener(() -> notifyListeners("pushStateChange", push.status())); push.configure();
    }
    private interface Operation { JSObject run() throws Exception; }
    private void run(PluginCall call, Operation operation) { executor.execute(() -> { try { call.resolve(operation.run()); } catch (Exception failure) { updater.error(failure.getMessage()); call.reject(failure.getMessage() == null ? "The update could not finish. Try again." : failure.getMessage()); } }); }
    @PluginMethod public void configure(PluginCall call) { run(call, () -> { updater.schedule(); AppUpdatePush.get(getContext()).configure(); return updater.status(); }); }
    @PluginMethod public void getStatus(PluginCall call) { run(call, () -> updater.status()); }
    @PluginMethod public void check(PluginCall call) { run(call, () -> updater.check(true)); }
    @PluginMethod public void download(PluginCall call) { run(call, () -> updater.download()); }
    @PluginMethod public void consumeUpdateIntent(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            Intent intent = getActivity().getIntent(); boolean requested = intent != null && "app.tadabbur.OPEN_UPDATE".equals(intent.getAction());
            if (requested) intent.setAction(null);
            JSObject result = new JSObject(); result.put("openUpdate", requested); call.resolve(result);
        });
    }
    @PluginMethod public void install(PluginCall call) {
        executor.execute(() -> {
            try {
                // A user tap invokes this method. A worker or notification never starts an installer.
                Intent install = updater.installer(); JSObject result = updater.status();
                boolean needsPermission = Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls();
                Intent target = needsPermission ? new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName())) : install;
                result.put("needsPermission", needsPermission);
                getActivity().runOnUiThread(() -> { try { getActivity().startActivity(target); call.resolve(result); } catch (Exception failure) { call.reject("Android could not open the installer. Use the official browser download instead."); } });
            } catch (Exception failure) { updater.error(failure.getMessage()); call.reject(failure.getMessage()); }
        });
    }
    @PluginMethod public void requestNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33) requestPermissionForAlias("updateNotifications", call, "notificationsResult");
        else run(call, () -> notificationsStatus());
    }
    @PluginMethod public void setPushEnabled(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        if (enabled) {
            if (Build.VERSION.SDK_INT >= 33 && !updater.notificationsEnabled()) requestPermissionForAlias("updateNotifications", call, "notificationsResult");
            else run(call, () -> notificationsStatus());
        } else run(call, () -> { AppUpdatePush.get(getContext()).disable(); return updater.status(); });
    }
    private JSObject notificationsStatus() throws Exception {
        if (updater.notificationsEnabled()) {
            AppUpdatePush.get(getContext()).enable();
            try { updater.check(true); } catch (Exception unavailable) { updater.error(unavailable.getMessage()); }
        }
        // Permission grant is still successful when the release provider is temporarily unreachable.
        return updater.status();
    }
    @PermissionCallback private void notificationsResult(PluginCall call) { run(call, () -> notificationsStatus()); }
    @PluginMethod public void notificationSettings(PluginCall call) {
        Intent intent = Build.VERSION.SDK_INT >= 26 ? new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName()).putExtra(Settings.EXTRA_CHANNEL_ID, AppUpdateManager.CHANNEL)
            : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        getActivity().runOnUiThread(() -> { try { getActivity().startActivity(intent); call.resolve(); } catch (Exception failure) { call.reject("Open Android settings to manage Tadabbur notifications."); } });
    }
    @Override protected void handleOnDestroy() { updater.setReleaseListener(null); AppUpdatePush.get(getContext()).setListener(null); executor.shutdown(); }
}
