package com.weeklycompass.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;

/** 到点弹出通知栏；点击打开启动页并带上 remind_date。 */
public class TaskReminderReceiver extends BroadcastReceiver {
    public static final String ACTION = "com.weeklycompass.app.TASK_REMIND";
    public static final String CHANNEL_ID = "weekly-compass-task";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        String date = intent.getStringExtra("date");
        int nid = intent.getIntExtra("nid", (int) (System.currentTimeMillis() & 0x7fffffff));

        ensureChannel(context);

        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (open == null) {
            open = new Intent();
            open.setClassName(context, "io.dcloud.PandoraEntry");
        }
        open.putExtra("remind_date", date == null ? "" : date);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pi = PendingIntent.getActivity(context, nid, open, flags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(context.getApplicationInfo().icon)
                .setContentTitle(title == null || title.length() == 0 ? "周罗盘" : title)
                .setContentText(body == null ? "" : body)
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setContentIntent(pi);

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(nid, builder.build());
        }
    }

    private void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "任务到点提醒",
                NotificationManager.IMPORTANCE_HIGH
        );
        channel.enableVibration(true);
        nm.createNotificationChannel(channel);
    }
}
