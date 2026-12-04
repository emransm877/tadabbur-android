package app.tadabbur.mushaf;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.InstallState;
import com.google.android.play.core.install.InstallStateUpdatedListener;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.InstallStatus;
import com.google.android.play.core.install.model.UpdateAvailability;

/** Google Play exclusively owns downloads, signatures, user confirmation and installation in this flavor. */
@CapacitorPlugin(name = "AppUpdater")
public final class AppUpdaterPlugin extends Plugin {
    private AppUpdateManager manager;
    private ActivityResultLauncher<IntentSenderRequest> launcher;
    private InstallStateUpdatedListener listener;
    private String installedVersion = "", state = "current", message = "Check Google Play for app updates.";
    private int availableVersionCode, progress;
    private boolean immediateAllowed, flexibleAllowed, flowStarted, startRequested, completeRequested, destroyed;
    private long queryGeneration;

    @Override public void load() {
        try { installedVersion = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0).versionName; }
        catch (Exception ignored) { /* App info will remain available through the Capacitor App plugin. */ }
        manager = AppUpdateManagerFactory.create(getContext());
        // Capacitor loads registered plugins in BridgeActivity.onCreate, before STARTED.
        launcher = getBridge().registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), result -> {
            if (destroyed) return;
            flowStarted = false;
            if (result.getResultCode() == Activity.RESULT_OK) query(null, false);
            else if (result.getResultCode() == Activity.RESULT_CANCELED) {
                state = "available"; message = "You can continue reading and update from Google Play when ready."; publish();
            } else fail(null, "Google Play could not start the update. Please try again or open the store.");
        });
        listener = update -> getActivity().runOnUiThread(() -> acceptInstallState(update));
        manager.registerListener(listener);
    }
    private JSObject snapshot() {
        JSObject result = new JSObject(); result.put("store", "play"); result.put("installedVersion", installedVersion);
        result.put("availableVersionCode", availableVersionCode); result.put("state", state); result.put("message", message);
        result.put("progress", progress); result.put("immediateAllowed", immediateAllowed); result.put("flexibleAllowed", flexibleAllowed);
        return result;
    }
    private void publish() { if (!destroyed) notifyListeners("playUpdateStateChange", snapshot()); }
    private void fail(PluginCall call, String explanation) {
        if (destroyed) { if (call != null) call.reject("The update screen closed. Please reopen the app."); return; }
        state = "error"; message = explanation; publish(); if (call != null) call.resolve(snapshot());
    }
    private void acceptInstallState(InstallState update) {
        if (destroyed) return;
        progress = update.totalBytesToDownload() > 0 ? (int) Math.min(100, update.bytesDownloaded() * 100 / update.totalBytesToDownload()) : 0;
        switch (update.installStatus()) {
            case InstallStatus.DOWNLOADED: state = "ready"; progress = 100; message = "Update downloaded. Tap Restart and update to finish with Google Play."; break;
            case InstallStatus.PENDING:
            case InstallStatus.DOWNLOADING: state = "downloading"; message = "Google Play is downloading the update."; break;
            case InstallStatus.INSTALLING: state = "downloading"; message = "Google Play is installing the update."; break;
            case InstallStatus.INSTALLED: state = "current"; progress = 100; flowStarted = false; message = "Tadabbur is up to date."; break;
            case InstallStatus.CANCELED: state = "available"; flowStarted = false; message = "You can continue reading and update from Google Play when ready."; break;
            case InstallStatus.FAILED: state = "error"; flowStarted = false; message = "Google Play could not finish the update. Please try again."; break;
            default: return;
        }
        queryGeneration++;
        publish();
    }
    private void acceptInfo(AppUpdateInfo info) {
        availableVersionCode = info.availableVersionCode();
        immediateAllowed = info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE);
        flexibleAllowed = info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE);
        progress = info.totalBytesToDownload() > 0 ? (int) Math.min(100, info.bytesDownloaded() * 100 / info.totalBytesToDownload()) : 0;
        if (info.installStatus() == InstallStatus.DOWNLOADED) { state = "ready"; progress = 100; message = "Update downloaded. Tap Restart and update to finish with Google Play."; }
        else if (info.installStatus() == InstallStatus.DOWNLOADING || info.installStatus() == InstallStatus.PENDING || info.installStatus() == InstallStatus.INSTALLING || info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS) { state = "downloading"; message = "Google Play is updating Tadabbur."; }
        else if (info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE) { state = "available"; message = "A new Tadabbur version is available on Google Play."; }
        else if (info.updateAvailability() == UpdateAvailability.UPDATE_NOT_AVAILABLE) { state = "current"; message = "Tadabbur is up to date on Google Play."; }
        else { state = "error"; message = "Open Google Play to check update availability."; }
    }
    private boolean launch(AppUpdateInfo info, int type) {
        try {
            boolean started = manager.startUpdateFlowForResult(info, launcher, AppUpdateOptions.newBuilder(type).build());
            flowStarted = started;
            if (!started) fail(null, "Open Google Play to start this update.");
            return started;
        } catch (Exception unavailable) { flowStarted = false; fail(null, "Open Google Play to start this update."); return false; }
    }
    private void query(PluginCall call, boolean resume) {
        if (destroyed) { if (call != null) call.reject("The update screen closed. Please reopen the app."); return; }
        // A background availability query must not supersede a user-triggered request in flight.
        if (startRequested || completeRequested) { if (call != null) call.resolve(snapshot()); return; }
        long generation = ++queryGeneration;
        manager.getAppUpdateInfo().addOnSuccessListener(info -> {
            if (destroyed) return;
            if (generation == queryGeneration) {
                acceptInfo(info);
                if (resume && !flowStarted && !startRequested && info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)) launch(info, AppUpdateType.IMMEDIATE);
                publish();
            }
            if (call != null) call.resolve(snapshot());
        }).addOnFailureListener(error -> { if (generation == queryGeneration) fail(call, "Connect to Google Play to check for updates, or open the store."); else if (call != null) call.resolve(snapshot()); });
    }
    @PluginMethod public void configure(PluginCall call) { getActivity().runOnUiThread(() -> query(call, false)); }
    @PluginMethod public void check(PluginCall call) { getActivity().runOnUiThread(() -> query(call, false)); }
    @PluginMethod public void getStatus(PluginCall call) { getActivity().runOnUiThread(() -> call.resolve(snapshot())); }
    @PluginMethod public void startUpdate(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (flowStarted || startRequested || completeRequested) { call.resolve(snapshot()); return; }
            startRequested = true; long generation = ++queryGeneration;
            manager.getAppUpdateInfo().addOnSuccessListener(info -> {
                if (destroyed) return;
                startRequested = false;
                if (generation != queryGeneration) { call.resolve(snapshot()); return; }
                acceptInfo(info);
                if (info.installStatus() != InstallStatus.DOWNLOADED && (info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE || info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS)) {
                    if (immediateAllowed) launch(info, AppUpdateType.IMMEDIATE);
                    else if (flexibleAllowed) launch(info, AppUpdateType.FLEXIBLE);
                    else { state = "available"; message = "Open Google Play to update Tadabbur."; }
                }
                publish(); call.resolve(snapshot());
            }).addOnFailureListener(error -> { startRequested = false; if (generation == queryGeneration) fail(call, "Connect to Google Play to start the update, or open the store."); else call.resolve(snapshot()); });
        });
    }
    @PluginMethod public void completeUpdate(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (startRequested || completeRequested) { call.resolve(snapshot()); return; }
            completeRequested = true; long generation = ++queryGeneration;
            manager.getAppUpdateInfo().addOnSuccessListener(info -> {
                if (destroyed) return;
                if (generation != queryGeneration) { completeRequested = false; call.resolve(snapshot()); return; }
                acceptInfo(info);
                if (info.installStatus() != InstallStatus.DOWNLOADED) { completeRequested = false; publish(); call.resolve(snapshot()); return; }
                manager.completeUpdate().addOnSuccessListener(ignored -> {
                    completeRequested = false;
                    if (generation == queryGeneration) { state = "downloading"; message = "Google Play is restarting Tadabbur to finish the update."; publish(); }
                    call.resolve(snapshot());
                }).addOnFailureListener(error -> { completeRequested = false; if (generation == queryGeneration) fail(call, "Google Play could not complete the update. Please try again."); else call.resolve(snapshot()); });
            }).addOnFailureListener(error -> { completeRequested = false; if (generation == queryGeneration) fail(call, "Connect to Google Play to finish the update."); else call.resolve(snapshot()); });
        });
    }
    @PluginMethod public void openStore(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            String appId = getContext().getPackageName();
            try {
                try { getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + appId)).setPackage("com.android.vending")); }
                catch (ActivityNotFoundException noStore) { getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + appId))); }
                call.resolve(snapshot());
            } catch (Exception unavailable) { call.reject("Open Google Play and search for Tadabbur."); }
        });
    }
    @Override protected void handleOnResume() { if (manager != null && !destroyed) query(null, true); }
    @Override protected void handleOnDestroy() { destroyed = true; if (manager != null && listener != null) manager.unregisterListener(listener); if (launcher != null) launcher.unregister(); }
}
