package com.puppy.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * 前台服务：保持一条到 Puppy 服务器的 SSE 长连接，收到新消息 / 动态 / 状态时发系统通知。
 * 不依赖 Google 服务，国内手机也能用；代价是状态栏有一条常驻的「正在接收消息」通知。
 */
public class PushService extends Service {
    private static final String TAG = "PuppyPush";
    private static final String CHANNEL_SERVICE = "puppy_service";
    private static final String CHANNEL_EVENTS = "puppy_events";
    private static final int SERVICE_NOTIFICATION_ID = 1001;

    private static volatile boolean appForeground = false;
    private static volatile boolean serviceRunning = false;

    public static void setAppForeground(boolean foreground) {
        appForeground = foreground;
    }

    public static boolean isRunning() {
        return serviceRunning;
    }

    private volatile boolean running = false;
    private Thread worker;
    private HttpURLConnection connection;

    @Override
    public void onCreate() {
        super.onCreate();
        createChannels();
        startAsForeground();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (!running) {
            running = true;
            serviceRunning = true;
            worker = new Thread(this::loop, "puppy-sse");
            worker.start();
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        running = false;
        serviceRunning = false;
        disconnect();
        super.onDestroy();
    }

    /** 用户从最近任务里划掉 App：先请求 2 秒后自启，减少“划掉就收不到通知”。 */
    @Override
    public void onTaskRemoved(android.content.Intent rootIntent) {
        PushScheduler.scheduleQuickRevive(this);
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void startAsForeground() {
        Notification notification = new NotificationCompat.Builder(this, CHANNEL_SERVICE)
                .setSmallIcon(R.drawable.ic_stat_puppy)
                .setContentTitle("Puppy")
                .setContentText("正在接收小狗的消息")
                .setOngoing(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setContentIntent(openAppIntent())
                .build();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(SERVICE_NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_REMOTE_MESSAGING);
        } else {
            startForeground(SERVICE_NOTIFICATION_ID, notification);
        }
    }

    private void createChannels() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager == null) return;

        NotificationChannel service = new NotificationChannel(
                CHANNEL_SERVICE, "后台连接", NotificationManager.IMPORTANCE_LOW);
        service.setDescription("保持连接以接收小狗的消息");
        service.setShowBadge(false);

        NotificationChannel events = new NotificationChannel(
                CHANNEL_EVENTS, "新消息与动态", NotificationManager.IMPORTANCE_HIGH);
        events.setDescription("小狗的新消息、新动态和状态更新");
        events.enableVibration(true);

        manager.createNotificationChannel(service);
        manager.createNotificationChannel(events);
    }

    private void loop() {
        int delay = 3000;
        while (running) {
            try {
                boolean ok = connectAndRead();
                if (!running) break;
                delay = ok ? 3000 : Math.min(delay * 2, 30000);
            } catch (Exception error) {
                Log.w(TAG, "事件流断开，稍后重连：" + error.getMessage());
                delay = Math.min(delay * 2, 30000);
            } finally {
                disconnect();
            }
            try {
                Thread.sleep(delay);
            } catch (InterruptedException interrupted) {
                Thread.currentThread().interrupt();
                break;
            }
        }
        stopSelf();
    }

    /** 返回 true 表示连接曾正常建立，可快速重连；false 表示服务端拒绝或参数缺失。 */
    private boolean connectAndRead() throws Exception {
        SharedPreferences prefs = getSharedPreferences(PuppyPushPlugin.PREFS, MODE_PRIVATE);
        String baseUrl = prefs.getString(PuppyPushPlugin.KEY_BASE_URL, "");
        String token = prefs.getString(PuppyPushPlugin.KEY_TOKEN, "");
        if (baseUrl.isEmpty() || token.isEmpty()) {
            running = false;
            serviceRunning = false;
            return false;
        }

        String endpoint = baseUrl.replaceAll("/+$", "") + "/api/events?token="
                + URLEncoder.encode(token, StandardCharsets.UTF_8.name());
        connection = (HttpURLConnection) new URL(endpoint).openConnection();
        connection.setRequestMethod("GET");
        connection.setRequestProperty("Accept", "text/event-stream");
        connection.setRequestProperty("Cache-Control", "no-cache");
        connection.setConnectTimeout(10000);
        connection.setReadTimeout(120000);

        int code = connection.getResponseCode();
        if (code == 401) {
            Log.w(TAG, "登录已失效，停止后台连接");
            running = false;
            serviceRunning = false;
            return false;
        }
        if (code != 200) throw new IllegalStateException("HTTP " + code);

        BufferedReader reader = new BufferedReader(new InputStreamReader(connection.getInputStream(), StandardCharsets.UTF_8));
        StringBuilder data = new StringBuilder();
        String line;
        while (running && (line = reader.readLine()) != null) {
            if (line.isEmpty()) {
                if (data.length() > 0) {
                    handleEvent(data.toString());
                    data.setLength(0);
                }
            } else if (line.startsWith("data:")) {
                if (data.length() > 0) data.append('\n');
                data.append(line.substring(5).trim());
            }
        }
        return true;
    }

    private void handleEvent(String raw) {
        try {
            JSONObject event = new JSONObject(raw);
            String title = event.optString("title", "Puppy");
            String body = event.optString("body", "");
            if (appForeground && isProcessForeground()) return;
            if (Build.VERSION.SDK_INT >= 33 && !NotificationManagerCompat.from(this).areNotificationsEnabled()) {
                return;
            }
            Notification notification = new NotificationCompat.Builder(this, CHANNEL_EVENTS)
                    .setSmallIcon(R.drawable.ic_stat_puppy)
                    .setContentTitle(title)
                    .setContentText(body)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                    .setAutoCancel(true)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setDefaults(NotificationCompat.DEFAULT_ALL)
                    .setContentIntent(openAppIntent())
                    .build();
            NotificationManagerCompat.from(this).notify((int) (System.currentTimeMillis() % 100000), notification);
        } catch (Exception error) {
            Log.w(TAG, "无法解析事件：" + raw, error);
        }
    }

    /** WebView 的 visibilitychange 偶尔不准，再用进程 importance 兜一层。 */
    private boolean isProcessForeground() {
        try {
            android.app.ActivityManager manager = (android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE);
            if (manager == null) return true;
            for (android.app.ActivityManager.RunningAppProcessInfo info : manager.getRunningAppProcesses()) {
                if (getPackageName().equals(info.processName)) {
                    return info.importance == android.app.ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND;
                }
            }
        } catch (Exception ignored) {
            // 查询失败时按 JS 上报的状态处理
        }
        return true;
    }

    private PendingIntent openAppIntent() {        Intent intent = new Intent(this, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(this, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void disconnect() {
        if (connection != null) {
            try {
                connection.disconnect();
            } catch (Exception ignored) {
                // 已经断开
            }
            connection = null;
        }
    }
}
