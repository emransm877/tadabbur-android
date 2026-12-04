package app.tadabbur.mushaf;

import android.os.Build;
import androidx.annotation.NonNull;
import androidx.work.Constraints;
import androidx.work.Data;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.OutOfQuotaPolicy;
import androidx.work.WorkManager;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

public final class AppUpdateMessagingService extends FirebaseMessagingService {
    @Override public void onNewToken(@NonNull String token) {
        // Tokens are never exposed to web content, logged or sent to an app-owned user database.
        AppUpdatePush.get(this).newToken();
    }
    @Override public void onMessageReceived(@NonNull RemoteMessage message) {
        // Treat the push solely as a wake-up signal. All version/download data comes from verified releases.
        if (!"app_update".equals(message.getData().get("type")) || !AppUpdatePush.get(this).enabled() || !AppUpdateManager.get(this).notificationsEnabled()) return;
        OneTimeWorkRequest.Builder request = new OneTimeWorkRequest.Builder(AppUpdateWorker.class)
            .setInputData(new Data.Builder().putBoolean("pushTriggered", true).build())
            .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build());
        // Android 12+ uses expedited jobs for the high-priority FCM exemption. Older versions use normal work.
        if (Build.VERSION.SDK_INT >= 31) request.setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST);
        WorkManager.getInstance(this).enqueueUniqueWork("tadabbur-push-update-check", ExistingWorkPolicy.KEEP,
            request.build());
    }
}
