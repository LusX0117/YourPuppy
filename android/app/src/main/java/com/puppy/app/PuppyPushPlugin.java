package com.puppy.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(
        name = "PuppyPush",
        permissions = {
                @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
        }
)
public class PuppyPushPlugin extends Plugin {
    static final String PREFS = "puppy_push";
    static final String KEY_BASE_URL = "baseUrl";
    static final String KEY_TOKEN = "token";

    @PluginMethod
    public void start(PluginCall call) {
        String baseUrl = call.getString("baseUrl");
        String token = call.getString("token");
        if (baseUrl == null || baseUrl.isEmpty() || token == null || token.isEmpty()) {
            call.reject("缺少服务器地址或登录凭证");
            return;
        }
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_BASE_URL, baseUrl).putString(KEY_TOKEN, token).apply();

        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "permissionCallback");
            return;
        }
        launchService(call);
    }

    @PermissionCallback
    private void permissionCallback(PluginCall call) {
        // 即使用户拒绝通知权限，也保持连接；页面内的角标和提示仍然可用。
        launchService(call);
    }

    private void launchService(PluginCall call) {
        try {
            Intent intent = new Intent(getContext(), PushService.class);
            ContextCompat.startForegroundService(getContext(), intent);
            PushScheduler.schedulePeriodic(getContext());
            call.resolve();
        } catch (Exception error) {
            call.reject("无法启动后台连接：" + error.getMessage());
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        try {
            getContext().stopService(new Intent(getContext(), PushService.class));
            SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            prefs.edit().remove(KEY_TOKEN).apply();
            call.resolve();
        } catch (Exception error) {
            call.reject("无法停止后台连接：" + error.getMessage());
        }
    }

    @PluginMethod
    public void setForeground(PluginCall call) {
        PushService.setAppForeground(Boolean.TRUE.equals(call.getBoolean("foreground", false)));
        call.resolve();
    }

    /** 通知权限、电池白名单与后台服务状态，供「通知设置」卡片展示。 */
    @PluginMethod
    public void notificationStatus(PluginCall call) {
        Context context = getContext();
        JSObject data = new JSObject();
        data.put("enabled", NotificationManagerCompat.from(context).areNotificationsEnabled());
        data.put("ignoringBatteryOptimizations", isIgnoringBatteryOptimizations());
        data.put("serviceRunning", PushService.isRunning());
        data.put("brand", Build.MANUFACTURER == null ? "" : Build.MANUFACTURER);
        data.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(data);
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Context context = getContext();
        try {
            Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, context.getPackageName())
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            openAppDetails(call);
        }
    }

    /** 把 App 加进电池优化白名单，减少息屏/后台被冻结。 */
    @PluginMethod
    public void requestIgnoreBatteryOptimizations(PluginCall call) {
        Context context = getContext();
        if (Build.VERSION.SDK_INT < 23 || isIgnoringBatteryOptimizations()) {
            call.resolve();
            return;
        }
        try {
            Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                    Uri.parse("package:" + context.getPackageName()))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("无法打开电池优化设置，请手动在系统设置中允许后台运行");
        }
    }

    /** 国产 ROM 的自启动管理页；找不到就退回应用详情页。 */
    @PluginMethod
    public void openAutoStartSettings(PluginCall call) {
        Context context = getContext();
        String brand = (Build.MANUFACTURER == null ? "" : Build.MANUFACTURER).toLowerCase();
        String[][] candidates;
        if (brand.contains("xiaomi") || brand.contains("redmi")) {
            candidates = new String[][]{
                    {"com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"},
                    {"com.miui.securitycenter", "com.miui.powercenter.PowerSettings"}
            };
        } else if (brand.contains("huawei") || brand.contains("honor")) {
            candidates = new String[][]{
                    {"com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
                    {"com.hihonor.systemmanager", "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
                    {"com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity"}
            };
        } else if (brand.contains("oppo") || brand.contains("oneplus") || brand.contains("realme")) {
            candidates = new String[][]{
                    {"com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"},
                    {"com.oplus.safecenter", "com.oplus.safecenter.startupapp.StartupAppListActivity"},
                    {"com.coloros.oppoguardelf", "com.coloros.powermanager.fuelgaue.PowerUsageModelActivity"}
            };
        } else if (brand.contains("vivo") || brand.contains("iqoo")) {
            candidates = new String[][]{
                    {"com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"},
                    {"com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"}
            };
        } else if (brand.contains("meizu")) {
            candidates = new String[][]{
                    {"com.meizu.safe", "com.meizu.safe.permission.SmartBGActivity"}
            };
        } else if (brand.contains("samsung")) {
            candidates = new String[][]{
                    {"com.samsung.android.lool", "com.samsung.android.sm.ui.battery.BatteryActivity"}
            };
        } else {
            candidates = new String[][]{};
        }

        for (String[] candidate : candidates) {
            try {
                Intent intent = new Intent().setComponent(new android.content.ComponentName(candidate[0], candidate[1]))
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                if (context.getPackageManager().resolveActivity(intent, 0) != null) {
                    context.startActivity(intent);
                    call.resolve();
                    return;
                }
            } catch (Exception ignored) {
                // 试下一个入口
            }
        }
        openAppDetails(call);
    }

    private boolean isIgnoringBatteryOptimizations() {
        if (Build.VERSION.SDK_INT < 23) return true;
        android.os.PowerManager power = (android.os.PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        return power != null && power.isIgnoringBatteryOptimizations(getContext().getPackageName());
    }

    private void openAppDetails(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + getContext().getPackageName()))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("无法打开系统设置，请手动进入应用信息页");
        }
    }

    @PluginMethod
    public void getVersion(PluginCall call) {        JSObject version = new JSObject();
        version.put("versionCode", BuildConfig.VERSION_CODE);
        version.put("versionName", BuildConfig.VERSION_NAME);
        call.resolve(version);
    }

    /** 下载新安装包并拉起系统安装器；进度通过 downloadProgress 事件回传。 */
    @PluginMethod
    public void installUpdate(PluginCall call) {
        String url = call.getString("url");
        if (url == null || url.isEmpty()) {
            call.reject("缺少安装包地址");
            return;
        }
        Context context = getContext();
        if (Build.VERSION.SDK_INT >= 26 && !context.getPackageManager().canRequestPackageInstalls()) {
            try {
                Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + context.getPackageName()));
                settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(settings);
            } catch (Exception ignored) {
                // 打不开设置页时仍然提示用户手动授权
            }
            call.reject("请先允许 Puppy 安装应用，再点一次更新");
            return;
        }
        call.resolve();
        new Thread(() -> downloadAndInstall(url), "puppy-update").start();
    }

    private void downloadAndInstall(String url) {
        Context context = getContext();
        File target = new File(context.getCacheDir(), "puppy-update.apk");
        HttpURLConnection connection = null;
        try {
            if (target.exists() && !target.delete()) throw new IllegalStateException("无法清理旧安装包");
            connection = (HttpURLConnection) new URL(url).openConnection();
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(60000);
            connection.setInstanceFollowRedirects(true);
            int code = connection.getResponseCode();
            if (code != 200) throw new IllegalStateException("下载失败：HTTP " + code);

            long total = connection.getContentLengthLong();
            try (InputStream input = connection.getInputStream();
                 FileOutputStream output = new FileOutputStream(target)) {
                byte[] buffer = new byte[8192];
                long written = 0;
                int lastPercent = -1;
                int read;
                while ((read = input.read(buffer)) != -1) {
                    output.write(buffer, 0, read);
                    written += read;
                    if (total > 0) {
                        int percent = (int) (written * 100 / total);
                        if (percent >= lastPercent + 5 || percent == 100) {
                            lastPercent = percent;
                            emitProgress(percent);
                        }
                    }
                }
            }

            Uri uri = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", target);
            Intent install = new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(uri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            context.startActivity(install);
            emit("downloadDone", new JSObject());
        } catch (Exception error) {
            if (target.exists()) target.delete();
            JSObject data = new JSObject();
            data.put("message", error.getMessage() == null ? "下载失败" : error.getMessage());
            emit("downloadError", data);
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private void emitProgress(int percent) {
        JSObject data = new JSObject();
        data.put("percent", percent);
        emit("downloadProgress", data);
    }

    private void emit(String event, JSObject data) {
        if (getActivity() == null) return;
        getActivity().runOnUiThread(() -> notifyListeners(event, data));
    }
}
