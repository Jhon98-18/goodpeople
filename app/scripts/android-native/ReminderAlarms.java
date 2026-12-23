package com.weeklycompass.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * 把提醒计划落到 SharedPreferences，供开机后重排 AlarmManager。
 * 与 JS syncTaskReminders 写入的 JSON 结构一致。
 */
public final class ReminderAlarms {
    public static final String PREFS = "weekly_compass_reminders";
    public static final String KEY_PLAN = "plan";
    public static final String KEY_IDS = "ids";
    public static final String ACTION = "com.weeklycompass.app.TASK_REMIND";

    private ReminderAlarms() {}

    public static void savePlan(Context context, String json) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_PLAN, json == null ? "[]" : json)
                .apply();
    }

    public static void rescheduleFromPrefs(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        cancelPersistedAlarms(context, am, prefs);
        String json = prefs.getString(KEY_PLAN, "[]");
        JSONArray arr;
        try {
            arr = new JSONArray(json);
        } catch (Exception e) {
            return;
        }
        long now = System.currentTimeMillis();
        for (int i = 0; i < arr.length(); i++) {
            try {
                JSONObject o = arr.getJSONObject(i);
                long fireAt = o.optLong("fireAt", 0);
                int nid = o.optInt("nid", 0);
                if (nid <= 0 || fireAt <= now) continue;
                Intent intent = new Intent(ACTION);
                intent.setClassName(context, "com.weeklycompass.app.TaskReminderReceiver");
                intent.putExtra("title", o.optString("title", ""));
                intent.putExtra("body", o.optString("body", ""));
                intent.putExtra("date", o.optString("date", ""));
                intent.putExtra("nid", nid);
                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= 23) {
                    flags |= PendingIntent.FLAG_IMMUTABLE;
                }
                PendingIntent pi = PendingIntent.getBroadcast(context, nid, intent, flags);
                try {
                    if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) {
                        am.set(AlarmManager.RTC_WAKEUP, fireAt, pi);
                    } else if (Build.VERSION.SDK_INT >= 23) {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, fireAt, pi);
                    } else {
                        am.setExact(AlarmManager.RTC_WAKEUP, fireAt, pi);
                    }
                } catch (SecurityException denied) {
                    am.set(AlarmManager.RTC_WAKEUP, fireAt, pi);
                }
            } catch (Exception ignored) {
                // 单条失败不影响其余
            }
        }
    }

    private static void cancelPersistedAlarms(
            Context context,
            AlarmManager alarmManager,
            SharedPreferences prefs
    ) {
        JSONArray ids;
        try {
            ids = new JSONArray(prefs.getString(KEY_IDS, "[]"));
        } catch (Exception ignored) {
            return;
        }
        for (int i = 0; i < ids.length(); i++) {
            int nid = ids.optInt(i, 0);
            if (nid <= 0) continue;
            Intent intent = new Intent(ACTION);
            intent.setClassName(context, "com.weeklycompass.app.TaskReminderReceiver");
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 23) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pi = PendingIntent.getBroadcast(context, nid, intent, flags);
            alarmManager.cancel(pi);
            pi.cancel();
        }
    }
}
