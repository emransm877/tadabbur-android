package app.tadabbur.mushaf;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.google.android.gms.tasks.Task;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;

/** FCM registration is explicitly opted into from App updates, independently of prayer reminders. */
final class AppUpdatePush {
    static final String TOPIC = "tadabbur-updates";
    private static AppUpdatePush instance;
    private final Context context;
    private final SharedPreferences prefs;
    private boolean pending;
    private long generation;
    private long operation;
    private Task<Void> teardown;
    private Runnable listener;

    private AppUpdatePush(Context context) {
        this.context = context.getApplicationContext();
        prefs = this.context.getSharedPreferences("app-update-push", Context.MODE_PRIVATE);
    }
    static synchronized AppUpdatePush get(Context context) { if (instance == null) instance = new AppUpdatePush(context); return instance; }
    private FirebaseMessaging messaging() {
        try { FirebaseApp.getInstance(); return FirebaseMessaging.getInstance(); }
        catch (IllegalStateException unconfigured) { return null; }
    }
    private String installedTopic() {
        try {
            String version = context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionName;
            return UpdatePolicy.validVersion(version) ? "tadabbur-installed-" + UpdatePolicy.plainVersion(version).replace('.', '-') : "";
        } catch (Exception unavailable) { return ""; }
    }
    synchronized void setListener(Runnable listener) { this.listener = listener; }
    private void changed() { Runnable callback = listener; if (callback != null) callback.run(); }
    synchronized JSObject status() {
        boolean configured = messaging() != null, enabled = prefs.getBoolean("enabled", false);
        JSObject result = new JSObject();
        result.put("pushConfigured", configured); result.put("pushEnabled", enabled);
        result.put("pushSubscribed", configured && enabled && AppUpdateManager.get(context).notificationsEnabled() && prefs.getBoolean("subscribed", false) && installedTopic().equals(prefs.getString("installedTopic", "")));
        result.put("pushMessage", prefs.getString("message", ""));
        return result;
    }
    synchronized boolean enabled() { return prefs.getBoolean("enabled", false); }
    synchronized void configure() {
        FirebaseMessaging messaging = messaging(); if (messaging == null) return;
        // Finish an explicit opt-out before re-registering after a rapid off/on toggle.
        if (teardown != null && !teardown.isComplete()) { messaging.setAutoInitEnabled(false); return; }
        if (!enabled() && (prefs.getBoolean("teardownNeeded", false) || prefs.getBoolean("attempted", false))) {
            messaging.setAutoInitEnabled(false); beginTeardown(messaging); return;
        }
        boolean allowed = enabled() && AppUpdateManager.get(context).notificationsEnabled();
        messaging.setAutoInitEnabled(allowed);
        if (allowed) subscribe(false);
    }
    synchronized void enable() {
        // Called only by the app-update alert controls, never by generic POST_NOTIFICATIONS grants.
        if (!enabled()) { generation++; prefs.edit().putBoolean("subscribed", false).putString("message", "Connecting instant update alerts…").apply(); }
        prefs.edit().putBoolean("enabled", true).apply();
        configure(); changed();
    }
    synchronized void disable() {
        generation++; operation++; pending = false;
        prefs.edit().putBoolean("enabled", false).putBoolean("subscribed", false).putBoolean("teardownNeeded", prefs.getBoolean("attempted", false)).putString("message", "Instant update alerts are off.").apply();
        FirebaseMessaging messaging = messaging();
        if (messaging != null) {
            messaging.setAutoInitEnabled(false);
            if (!prefs.getBoolean("attempted", false)) { changed(); return; }
            if (teardown != null && !teardown.isComplete()) { changed(); return; }
            beginTeardown(messaging);
        }
        changed();
    }
    private void beginTeardown(FirebaseMessaging messaging) {
        prefs.edit().putBoolean("teardownNeeded", true).apply();
        String old = prefs.getString("installedTopic", ""), current = installedTopic();
        // Topic operations run in order in the SDK. Delete the token after removing subscriptions.
        Task<Void> removed = messaging.unsubscribeFromTopic(TOPIC);
        if (!old.isEmpty()) removed = removed.continueWithTask(ignored -> messaging.unsubscribeFromTopic(old));
        if (!current.isEmpty() && !current.equals(old)) removed = removed.continueWithTask(ignored -> messaging.unsubscribeFromTopic(current));
        teardown = removed.continueWithTask(ignored -> messaging.deleteToken());
        teardown.addOnCompleteListener(task -> {
            synchronized (AppUpdatePush.this) {
                if (task.isSuccessful()) {
                    SharedPreferences.Editor edit = prefs.edit().remove("teardownNeeded");
                    if (!enabled()) edit.remove("attempted").remove("installedTopic");
                    edit.apply();
                }
                if (enabled()) configure();
                changed();
            }
        });
    }
    synchronized void newToken() {
        generation++; prefs.edit().putBoolean("subscribed", false).apply();
        if (enabled() && AppUpdateManager.get(context).notificationsEnabled()) subscribe(true);
    }
    private synchronized void subscribe(boolean force) {
        FirebaseMessaging messaging = messaging(); String current = installedTopic();
        if (messaging == null || current.isEmpty() || !enabled() || !AppUpdateManager.get(context).notificationsEnabled() || pending || teardown != null && !teardown.isComplete()) return;
        if (!force && prefs.getBoolean("subscribed", false) && current.equals(prefs.getString("installedTopic", ""))) return;
        pending = true; long subscribing = generation, subscriptionOperation = ++operation; String old = prefs.getString("installedTopic", "");
        prefs.edit().putBoolean("attempted", true).putBoolean("subscribed", false).putString("message", "Connecting instant update alerts…").apply();
        messaging.setAutoInitEnabled(true);
        Task<Void> subscribed = messaging.subscribeToTopic(TOPIC).onSuccessTask(ignored -> messaging.subscribeToTopic(current));
        if (!old.isEmpty() && !old.equals(current)) subscribed = subscribed.onSuccessTask(ignored -> messaging.unsubscribeFromTopic(old));
        subscribed.addOnCompleteListener(task -> {
            synchronized (AppUpdatePush.this) {
                if (subscriptionOperation != operation) return;
                pending = false;
                if (subscribing != generation) { if (enabled()) subscribe(true); return; }
                boolean success = task.isSuccessful() && enabled() && AppUpdateManager.get(context).notificationsEnabled();
                SharedPreferences.Editor edit = prefs.edit().putBoolean("subscribed", success).putString("message", success ? "Instant update alerts are connected." : "Instant alerts will reconnect when the service is available.");
                if (success) edit.putString("installedTopic", current);
                edit.apply(); changed();
            }
        });
    }
}
