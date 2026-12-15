package com.puppy.app;

import android.app.job.JobParameters;
import android.app.job.JobService;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import androidx.core.content.ContextCompat;

/** 周期性巡检：只要还登录着且服务没在跑，就把它重新拉起来。 */
public class PushReviveJobService extends JobService {
    @Override
    public boolean onStartJob(JobParameters params) {
        SharedPreferences prefs = getSharedPreferences(PuppyPushPlugin.PREFS, Context.MODE_PRIVATE);
        String token = prefs.getString(PuppyPushPlugin.KEY_TOKEN, "");
        if (!token.isEmpty()) {
            try {
                ContextCompat.startForegroundService(this, new Intent(this, PushService.class));
            } catch (Exception ignored) {
                // 系统此时不允许后台启动，等下一次巡检
            }
        }
        return false;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true;
    }
}
