package com.puppy.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import androidx.core.content.ContextCompat;

/**
 * 重启、App 被覆盖安装、或从最近任务被划掉后，把后台连接接回来。
 * 只要还留着登录凭证才动作，退出登录后不会白跑。
 */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        boolean boot = Intent.ACTION_BOOT_COMPLETED.equals(action)
                || "android.intent.action.QUICKBOOT_POWERON".equals(action)
                || "com.htc.intent.action.QUICKBOOT_POWERON".equals(action);
        boolean replaced = Intent.ACTION_MY_PACKAGE_REPLACED.equals(action);
        boolean revive = PushScheduler.ACTION_REVIVE.equals(action);
        if (!boot && !replaced && !revive) return;

        SharedPreferences prefs = context.getSharedPreferences(PuppyPushPlugin.PREFS, Context.MODE_PRIVATE);
        if (prefs.getString(PuppyPushPlugin.KEY_TOKEN, "").isEmpty()) return;

        PushScheduler.schedulePeriodic(context);
        try {
            ContextCompat.startForegroundService(context, new Intent(context, PushService.class));
        } catch (Exception ignored) {
            // 系统限制后台启动时放弃，JobScheduler 巡检还会再试
        }
    }
}
