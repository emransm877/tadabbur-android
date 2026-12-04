package app.tadabbur.mushaf;

import android.content.Context;
import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

public final class AppUpdateWorker extends Worker {
    public AppUpdateWorker(@NonNull Context context, @NonNull WorkerParameters parameters) { super(context, parameters); }
    @NonNull @Override public Result doWork() {
        AppUpdateManager updater = AppUpdateManager.get(getApplicationContext());
        try {
            if (getInputData().getBoolean("pushRegistration", false)) AppUpdatePush.get(getApplicationContext()).configure();
            else if (getInputData().getBoolean("downloadReady", false)) updater.notice(true);
            else if (getInputData().getBoolean("pushTriggered", false)) {
                AppUpdatePush push = AppUpdatePush.get(getApplicationContext());
                if (!push.enabled() || !updater.notificationsEnabled()) return Result.success();
                updater.check(false);
                // Opt-out or permission revocation while the network request was running must suppress the alert.
                if (push.enabled() && updater.notificationsEnabled()) { updater.signalReleaseChange(); updater.notice(false); }
            } else {
                // Also retry persisted token cleanup when connected background work next runs.
                AppUpdatePush.get(getApplicationContext()).configure();
                updater.check(true);
            }
            return Result.success();
        }
        catch (Exception failure) { updater.error(failure.getMessage()); return getRunAttemptCount() < 2 ? Result.retry() : Result.failure(); }
    }
}
