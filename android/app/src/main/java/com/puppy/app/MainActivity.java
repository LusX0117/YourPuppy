package com.puppy.app;

import android.os.Bundle;
import android.webkit.ValueCallback;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PuppyPushPlugin.class);
        registerPlugin(PuppyMediaPlugin.class);
        super.onCreate(savedInstanceState);
    }

    /**
     * 返回键与侧滑手势：先问前端是否还能回退（路由栈），前端返回 handled 就留在
     * App 内；只有停在首页时才真正退出。
     */
    @Override
    public void onBackPressed() {
        if (getBridge() == null || getBridge().getWebView() == null) {
            super.onBackPressed();
            return;
        }
        getBridge().getWebView().evaluateJavascript(
            "(function(){try{return (window.__puppyHandleBack && window.__puppyHandleBack()) || 'exit';}catch(e){return 'exit';}})()",
            new ValueCallback<String>() {
                @Override
                public void onReceiveValue(String value) {
                    String result = value == null ? "" : value.replace("\"", "");
                    if (!"handled".equals(result)) {
                        finish();
                    }
                }
            }
        );
    }
}
