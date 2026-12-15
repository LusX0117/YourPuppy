package com.puppy.app;

import android.content.ContentValues;
import android.content.Context;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

@CapacitorPlugin(name = "PuppyMedia")
public class PuppyMediaPlugin extends Plugin {

    @PluginMethod
    public void saveImage(PluginCall call) {
        String dataUrl = call.getString("dataUrl");
        String fileName = call.getString("fileName", "puppy-" + System.currentTimeMillis() + ".jpg");
        if (dataUrl == null || !dataUrl.startsWith("data:image/") || !dataUrl.contains(",")) {
            call.reject("图片数据不正确");
            return;
        }

        try {
            int comma = dataUrl.indexOf(',');
            String header = dataUrl.substring(5, comma);
            String mime = header.split(";")[0];
            if (!mime.startsWith("image/")) mime = "image/jpeg";
            byte[] bytes = Base64.decode(dataUrl.substring(comma + 1), Base64.DEFAULT);
            String safeName = fileName.replaceAll("[^A-Za-z0-9._-]", "_");
            if (!safeName.toLowerCase().endsWith(".jpg")
                    && !safeName.toLowerCase().endsWith(".jpeg")
                    && !safeName.toLowerCase().endsWith(".png")
                    && !safeName.toLowerCase().endsWith(".webp")) {
                safeName = safeName + ".jpg";
            }

            Uri uri;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, safeName);
                values.put(MediaStore.Images.Media.MIME_TYPE, mime);
                values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Puppy");
                values.put(MediaStore.Images.Media.IS_PENDING, 1);
                uri = getContext().getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    call.reject("无法创建相册文件");
                    return;
                }
                try (OutputStream stream = getContext().getContentResolver().openOutputStream(uri)) {
                    if (stream == null) throw new IllegalStateException("无法写入相册");
                    stream.write(bytes);
                }
                ContentValues done = new ContentValues();
                done.put(MediaStore.Images.Media.IS_PENDING, 0);
                getContext().getContentResolver().update(uri, done, null, null);
            } else {
                File dir = new File(getContext().getExternalFilesDir(Environment.DIRECTORY_PICTURES), "Puppy");
                if (!dir.exists() && !dir.mkdirs()) {
                    call.reject("无法创建图片目录");
                    return;
                }
                File file = new File(dir, safeName);
                try (FileOutputStream stream = new FileOutputStream(file)) {
                    stream.write(bytes);
                }
                MediaScannerConnection.scanFile(
                        getContext(),
                        new String[]{file.getAbsolutePath()},
                        new String[]{mime},
                        null
                );
                uri = Uri.fromFile(file);
            }

            JSObject result = new JSObject();
            result.put("uri", uri.toString());
            call.resolve(result);
        } catch (Exception error) {
            call.reject("保存图片失败：" + error.getMessage(), error);
        }
    }
}
