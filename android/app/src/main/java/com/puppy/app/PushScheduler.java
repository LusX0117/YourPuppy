package com.puppy.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.SystemClock;

/**
 * 后台连接的看门狗：定时 Job + 被清理后的一次性 Alarm，
 * 让 SSE 服务在国产 ROM 杀掉进程后有机会自己回来。
 */
final class PushScheduler {
    static final String ACTION_REVIVE = "com.puppy.app.REVIVE";
    private static final int JOB_ID = 4301;

    private PushScheduler() {}

    /** 15 分钟一次的保底巡检（JobScheduler 允许的最小周期）。 */
    static void schedulePeriodic(Context context) {
        if (Build.VERSION.SDK_INT < 21) return;
        try {
            JobScheduler scheduler = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (scheduler == null) return;
            ComponentName component = new ComponentName(context, PushReviveJobService.class);
            JobInfo job = new JobInfo.Builder(JOB_ID, component)
                    .setPersisted(true)
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setPeriodic(15 * 60 * 1000L)
                    .build();
            scheduler.schedule(job);
        } catch (Exception ignored) {
            // 部分 ROM 关闭了 JobScheduler，退回只靠 Alarm
        }
    }

    /** 用户从最近任务里划掉 App 后，2 秒后尝试把服务拉回来。 */
    static void scheduleQuickRevive(Context context) {
        try {
            AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (manager == null) return;
            Intent intent = new Intent(context, BootReceiver.class).setAction(ACTION_REVIVE);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pending = PendingIntent.getBroadcast(context, 4302, intent, flags);
            long at = SystemClock.elapsedRealtime() + 2000;
            if (Build.VERSION.SDK_INT >= 23) {
                manager.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pending);
            } else {
                manager.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pending);
            }
        } catch (Exception ignored) {
            // 精确闹钟被限制时，下次打开 App 仍会重连
        }
    }
}
