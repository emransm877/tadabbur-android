package app.tadabbur.mushaf;

import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.work.Data;
import androidx.work.OneTimeWorkRequest;
import androidx.work.WorkManager;

public final class AppUpdateDownloadReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        if (!DownloadManager.ACTION_DOWNLOAD_COMPLETE.equals(intent.getAction())) return;
        AppUpdateManager updater = AppUpdateManager.get(context);
        if (!updater.ownsDownload(intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1))) return;
        // Verification and its notification outlive this short broadcast without holding a receiver open.
        WorkManager.getInstance(context).enqueue(new OneTimeWorkRequest.Builder(AppUpdateWorker.class)
            .setInputData(new Data.Builder().putBoolean("downloadReady", true).build()).build());
    }
}
