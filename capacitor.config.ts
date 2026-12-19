import type { CapacitorConfig } from '@capacitor/cli';

// 两个发布包共用同一套源码，只在这里和 android/app/build.gradle 区分品牌。
// 官方包：PUPPY_FLAVOR=official（默认）→ com.puppy.app / Puppy
// 空白包：PUPPY_FLAVOR=yourpuppy → com.yourpuppy.app / YourPuppy
const openSource = process.env.PUPPY_FLAVOR === 'yourpuppy';

const config: CapacitorConfig = {
  appId: openSource ? 'com.yourpuppy.app' : 'com.puppy.app',
  appName: openSource ? 'YourPuppy' : 'Puppy',
  webDir: 'dist',
  server: {
    // 内嵌页面走 http://localhost，避免 https 页面请求 http 接口被 WebView 当成混合内容拦掉
    androidScheme: 'http',
    cleartext: true,
    // iOS 用自定义 scheme，明文自托管地址的放行在 ios/App/App/Info.plist 的 ATS 里配置
    iosScheme: 'capacitor',
  },
  android: {
    allowMixedContent: true,
  },
  plugins: {
    // 原生 HTTP：绕开 WebView 的跨域/混合内容限制，手机上更稳
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
