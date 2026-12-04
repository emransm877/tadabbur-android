package app.tadabbur.mushaf;

import android.Manifest;
import android.app.DownloadManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import com.getcapacitor.JSObject;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.TimeUnit;

final class AppUpdateManager {
    static final String CHANNEL = "tadabbur-app-updates";
    private static final int NOTICE = 38021;
    private static final long HOUR = 60 * 60 * 1000L;
    private static AppUpdateManager instance;
    private final Context context;
    private final SharedPreferences prefs;
    private Runnable releaseListener;
    private AppUpdateManager(Context context) { this.context = context.getApplicationContext(); prefs = this.context.getSharedPreferences("app-updates", Context.MODE_PRIVATE); }
    static synchronized AppUpdateManager get(Context context) { if (instance == null) instance = new AppUpdateManager(context); return instance; }
    synchronized void setReleaseListener(Runnable listener) { releaseListener = listener; }
    synchronized void signalReleaseChange() { if (releaseListener != null) releaseListener.run(); }

    void schedule() {
        createChannel();
        WorkManager.getInstance(context).enqueueUniquePeriodicWork("tadabbur-official-updates", ExistingPeriodicWorkPolicy.KEEP,
            new PeriodicWorkRequest.Builder(AppUpdateWorker.class, 1, TimeUnit.HOURS)
                .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .setBackoffCriteria(androidx.work.BackoffPolicy.EXPONENTIAL, 15, TimeUnit.MINUTES).build());
    }
    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "App updates", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("New official Tadabbur versions and downloaded updates");
            context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
    }
    private PackageInfo installed() throws PackageManager.NameNotFoundException { return context.getPackageManager().getPackageInfo(context.getPackageName(), signatureFlags()); }
    private int signatureFlags() { return Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES; }
    private long versionCode(PackageInfo info) { return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode; }
    private JSONObject release() { try { return new JSONObject(prefs.getString("release", "{}")); } catch (Exception ignored) { return new JSONObject(); } }
    private void clearRelease() {
        boolean changed = prefs.contains("release");
        prefs.edit().remove("release").remove("error").remove("raw").remove("etag").apply();
        NotificationManagerCompat.from(context).cancel(NOTICE);
        if (changed && releaseListener != null) releaseListener.run();
    }
    private JSONObject validate(JSONObject raw) throws Exception {
        String tag = raw.optString("tag_name");
        if (raw.optBoolean("draft", true) || raw.optBoolean("prerelease", true) || !UpdatePolicy.validVersion(tag)) return null;
        JSONArray assets = raw.optJSONArray("assets");
        if (assets == null) return null;
        JSONObject chosen = null;
        for (int i = 0; i < assets.length(); i++) {
            JSONObject asset = assets.optJSONObject(i); if (asset == null) continue;
            String name = asset.optString("name"), url = asset.optString("browser_download_url");
            long size = asset.optLong("size");
            if (!"uploaded".equals(asset.optString("state")) || size <= 0 || size > 500L * 1024 * 1024 || !UpdatePolicy.officialApk(tag, name, url)) continue;
            JSONObject result = new JSONObject().put("tag", tag).put("name", name).put("url", url).put("size", size);
            String digest = asset.optString("digest");
            if (digest.matches("sha256:[a-fA-F0-9]{64}")) result.put("digest", digest.substring(7).toLowerCase(java.util.Locale.ROOT));
            chosen = result;
            if (name.equals("Tadabbur-" + UpdatePolicy.plainVersion(tag) + ".apk")) break;
        }
        return chosen;
    }
    private JSONObject fetch(String endpoint, boolean primary) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(endpoint).openConnection();
        connection.setConnectTimeout(12000); connection.setReadTimeout(12000); connection.setInstanceFollowRedirects(false);
        connection.setRequestProperty("Accept", "application/vnd.github+json"); connection.setRequestProperty("User-Agent", "Tadabbur-Android-Updater");
        if (primary && !prefs.getString("etag", "").isEmpty() && !prefs.getString("raw", "").isEmpty()) connection.setRequestProperty("If-None-Match", prefs.getString("etag", ""));
        try {
            int status = connection.getResponseCode();
            if (status == 304 && primary) return new JSONObject(prefs.getString("raw", "{}"));
            if (status == 404 && primary) return new JSONObject();
            if (status == 403 || status == 429) {
                long reset = 0; try { reset = Long.parseLong(connection.getHeaderField("x-ratelimit-reset")) * 1000; } catch (Exception ignored) { }
                long retry = 15 * 60 * 1000L; try { retry = Long.parseLong(connection.getHeaderField("retry-after")) * 1000; } catch (Exception ignored) { }
                if (primary) prefs.edit().putLong("blockedUntil", Math.min(System.currentTimeMillis() + HOUR, Math.max(System.currentTimeMillis() + 60000, Math.max(reset, System.currentTimeMillis() + retry)))).apply();
                throw new java.io.IOException("The official release service is busy. Try again shortly.");
            }
            if (status != 200) throw new java.io.IOException("Could not check the official release. Try again when connected.");
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            try (InputStream input = connection.getInputStream()) { byte[] buffer = new byte[8192]; int count; while ((count = input.read(buffer)) != -1) { if (bytes.size() + count > 1024 * 1024) throw new java.io.IOException("Release metadata was too large."); bytes.write(buffer, 0, count); } }
            JSONObject raw = new JSONObject(bytes.toString(StandardCharsets.UTF_8.name()));
            if (primary) prefs.edit().putString("raw", raw.toString()).putString("etag", connection.getHeaderField("ETag") == null ? "" : connection.getHeaderField("ETag")).apply();
            return raw;
        } finally { connection.disconnect(); }
    }
    synchronized JSObject check(boolean notify) throws Exception {
        JSONObject raw;
        try {
            if (prefs.getLong("blockedUntil", 0) > System.currentTimeMillis()) throw new java.io.IOException("Release service cooldown.");
            raw = fetch(UpdatePolicy.API, true);
        } catch (Exception unavailable) { raw = fetch(UpdatePolicy.FALLBACK, false); }
        JSONObject verified = validate(raw);
        if (verified == null || !UpdatePolicy.newer(verified.optString("tag"), installed().versionName)) { clearRelease(); return status(); }
        JSONObject previous = release();
        prefs.edit().putString("release", verified.toString()).putLong("checkedAt", System.currentTimeMillis()).remove("error").apply();
        if (notify && releaseListener != null && (!previous.optString("tag").equals(verified.optString("tag")) || !previous.optString("url").equals(verified.optString("url")))) releaseListener.run();
        if (notify) notice(false);
        return status();
    }
    synchronized void error(String message) { prefs.edit().putString("error", message == null ? "Update check could not finish. Try again." : message).apply(); }
    private DownloadManager downloads() { return (DownloadManager) context.getSystemService(Context.DOWNLOAD_SERVICE); }
    private File downloadFile() throws java.io.IOException { File directory = context.getExternalFilesDir(null); if (directory == null) throw new java.io.IOException("Update storage is unavailable. Try again after reconnecting device storage."); return new File(directory, "updates/official-update.apk"); }

    synchronized JSObject download() throws Exception {
        // Always reverify release availability before a user starts a transfer.
        check(false);
        JSONObject current = release();
        if (!UpdatePolicy.newer(current.optString("tag"), installed().versionName)) throw new java.io.IOException("No newer official Android release is ready.");
        JSObject status = status();
        if (("downloading".equals(status.getString("state")) || "ready".equals(status.getString("state"))) && current.optString("tag").equals(prefs.getString("downloadTag", ""))) return status;
        long old = prefs.getLong("downloadId", -1); if (old != -1) downloads().remove(old);
        File target = downloadFile();
        if (!target.getParentFile().isDirectory() && !target.getParentFile().mkdirs()) throw new java.io.IOException("Could not prepare update storage.");
        if (target.exists() && !target.delete()) throw new java.io.IOException("Could not replace the previous download.");
        DownloadManager.Request request = new DownloadManager.Request(Uri.parse(current.getString("url")))
            .setTitle("Tadabbur " + UpdatePolicy.plainVersion(current.getString("tag")))
            .setDescription("Official app update — open Tadabbur to approve installation")
            .setMimeType("application/vnd.android.package-archive")
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
            .setAllowedOverMetered(true).setAllowedOverRoaming(false).setDestinationUri(Uri.fromFile(target));
        long id = downloads().enqueue(request);
        prefs.edit().putLong("downloadId", id).putString("downloadTag", current.getString("tag")).putString("downloadRelease", current.toString()).remove("error").apply();
        return status();
    }
    private JSONObject downloadedRelease() throws Exception { return new JSONObject(prefs.getString("downloadRelease", "{}")); }
    private static String hex(byte[] bytes) { StringBuilder result = new StringBuilder(); for (byte value : bytes) result.append(String.format(java.util.Locale.ROOT, "%02x", value & 255)); return result.toString(); }
    private Signature[] signers(PackageInfo info) {
        if (Build.VERSION.SDK_INT >= 28) return info.signingInfo == null ? null : info.signingInfo.getApkContentsSigners();
        return info.signatures;
    }
    private String[] fingerprints(PackageInfo info) throws Exception {
        Signature[] signatures = signers(info); if (signatures == null || signatures.length == 0) throw new SecurityException("The update signing identity could not be verified.");
        String[] result = new String[signatures.length]; for (int i = 0; i < signatures.length; i++) result[i] = hex(MessageDigest.getInstance("SHA-256").digest(signatures[i].toByteArray())); Arrays.sort(result); return result;
    }
    private void verifyDownload() throws Exception {
        JSONObject expected = downloadedRelease(); File file = downloadFile();
        if (!file.isFile() || file.length() != expected.optLong("size", -1)) throw new SecurityException("The download is incomplete. Download the update again.");
        if (!expected.optString("digest").isEmpty()) {
            MessageDigest hash = MessageDigest.getInstance("SHA-256");
            try (InputStream input = new FileInputStream(file)) { byte[] buffer = new byte[32768]; int count; while ((count = input.read(buffer)) != -1) hash.update(buffer, 0, count); }
            if (!expected.getString("digest").equals(hex(hash.digest()))) throw new SecurityException("The download checksum did not match. Download the update again.");
        }
        PackageInfo archive = context.getPackageManager().getPackageArchiveInfo(file.getAbsolutePath(), signatureFlags()), current = installed();
        if (archive == null || !context.getPackageName().equals(archive.packageName) || !UpdatePolicy.plainVersion(expected.optString("tag")).equals(archive.versionName)
            || !UpdatePolicy.newer(archive.versionName, current.versionName) || versionCode(archive) <= versionCode(current)) throw new SecurityException("This APK is not a newer Tadabbur update.");
        if (!Arrays.equals(fingerprints(current), fingerprints(archive))) throw new SecurityException("The update is not signed with Tadabbur's installed signing identity.");
    }
    boolean notificationsEnabled() {
        if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        if (Build.VERSION.SDK_INT >= 26) { NotificationChannel channel = context.getSystemService(NotificationManager.class).getNotificationChannel(CHANNEL); if (channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE) return false; }
        return true;
    }
    synchronized JSObject status() throws Exception {
        JSONObject available = release(); String installedVersion = installed().versionName;
        boolean newer = UpdatePolicy.newer(available.optString("tag"), installedVersion);
        JSObject result = new JSObject(); String state = newer ? "available" : "idle", message = prefs.getString("error", ""); int progress = 0;
        long id = prefs.getLong("downloadId", -1);
        if (newer && id != -1 && available.optString("tag").equals(prefs.getString("downloadTag", ""))) {
            try (Cursor cursor = downloads().query(new DownloadManager.Query().setFilterById(id))) {
                if (cursor != null && cursor.moveToFirst()) {
                    int downloadState = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                    long total = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)), done = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                    progress = total > 0 ? (int) Math.min(100, done * 100 / total) : 0;
                    if (downloadState == DownloadManager.STATUS_SUCCESSFUL) {
                        try { verifyDownload(); state = "ready"; progress = 100; message = "Update verified. Tap Install update to approve it in Android."; }
                        catch (Exception failure) { state = "error"; message = failure.getMessage(); }
                    } else if (downloadState == DownloadManager.STATUS_FAILED) { state = "error"; message = "The download could not finish. Tap Download update to retry."; }
                    else { state = "downloading"; message = downloadState == DownloadManager.STATUS_PAUSED ? "Download waiting for a connection. It will resume automatically." : "Downloading the official update…"; }
                }
            }
        }
        result.put("state", state); result.put("availableVersion", newer ? UpdatePolicy.plainVersion(available.optString("tag")) : ""); result.put("installedVersion", installedVersion);
        result.put("progress", progress); result.put("message", message); result.put("notificationsEnabled", notificationsEnabled());
        result.put("canInstall", Build.VERSION.SDK_INT < 26 || context.getPackageManager().canRequestPackageInstalls());
        JSObject push = AppUpdatePush.get(context).status();
        for (String key : new String[] { "pushConfigured", "pushEnabled", "pushSubscribed", "pushMessage" }) result.put(key, push.opt(key));
        return result;
    }
    synchronized Intent installer() throws Exception {
        // A downloaded file is not authority to install a withdrawn or replaced release.
        check(false);
        JSONObject latest = release(), downloaded = downloadedRelease();
        if (!latest.optString("tag").equals(downloaded.optString("tag")) || !latest.optString("url").equals(downloaded.optString("url"))
            || latest.optLong("size", -1) != downloaded.optLong("size", -2) || !latest.optString("digest").equals(downloaded.optString("digest")))
            throw new IllegalStateException("The official release changed. Check for updates and download the current version.");
        JSObject state = status(); if (!"ready".equals(state.getString("state"))) throw new IllegalStateException("Download and verify the update first.");
        // Verify again at the installation boundary; never install from web-supplied paths or URLs.
        verifyDownload();
        Uri file = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", downloadFile());
        return new Intent(Intent.ACTION_VIEW).setDataAndType(file, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    }
    synchronized void notice(boolean downloaded) throws Exception {
        createChannel(); if (!notificationsEnabled()) return;
        JSObject state = status(); String tag = state.getString("availableVersion"); if (tag == null || tag.isEmpty()) return;
        if (downloaded && !"ready".equals(state.getString("state"))) return;
        boolean ready = downloaded || "ready".equals(state.getString("state"));
        String key = tag + (ready ? ":ready" : ":available");
        if (key.equals(prefs.getString("notified", "")) && System.currentTimeMillis() - prefs.getLong("notifiedAt", 0) < 24 * HOUR) return;
        PendingIntent open = PendingIntent.getActivity(context, NOTICE, new Intent(context, MainActivity.class).setAction("app.tadabbur.OPEN_UPDATE").addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder notification = new NotificationCompat.Builder(context, CHANNEL).setSmallIcon(R.drawable.ic_stat_tadabbur)
            .setContentTitle(ready ? "Tadabbur update ready to install" : "Tadabbur " + tag + " is available")
            .setContentText(ready ? "Tap to open Tadabbur and approve installation." : "Open Tadabbur to download the latest official update.")
            .setContentIntent(open).setAutoCancel(true).setOnlyAlertOnce(true).setCategory(NotificationCompat.CATEGORY_STATUS);
        try {
            NotificationManagerCompat.from(context).notify(NOTICE, notification.build());
            prefs.edit().putString("notified", key).putLong("notifiedAt", System.currentTimeMillis()).apply();
        } catch (SecurityException denied) { /* Permission may be revoked after the check. In-app updates remain available. */ }
    }
    // SharedPreferences reads are thread-safe; do not wait on a network check from a broadcast's main thread.
    boolean ownsDownload(long id) { return id >= 0 && id == prefs.getLong("downloadId", -1); }
}
