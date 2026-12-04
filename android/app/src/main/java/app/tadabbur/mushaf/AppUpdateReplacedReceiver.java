package app.tadabbur.mushaf;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.work.Constraints;
import androidx.work.Data;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.WorkManager;

/** Updates the installed-version topic after an in-place upgrade without requiring a first launch. */
public final class AppUpdateReplacedReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        if (!Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction()) || !AppUpdatePush.get(context).enabled()) return;
        WorkManager.getInstance(context).enqueueUniqueWork("tadabbur-push-registration", ExistingWorkPolicy.REPLACE,
            new OneTimeWorkRequest.Builder(AppUpdateWorker.class)
                .setInputData(new Data.Builder().putBoolean("pushRegistration", true).build())
                .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build());
    }
}
