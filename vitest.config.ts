import path from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    'import.meta.env.MIAODA_CLIENT_BASE_PATH': JSON.stringify('/'),
    // 测试统一打 global-setup 启动的真实后端（内存 SQLite）
    'import.meta.env.VITE_API_BASE': JSON.stringify('http://127.0.0.1:23899'),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    setupFiles: ['./src/test/setup.ts'],
    globalSetup: ['./src/test/global-setup.ts'],
    restoreMocks: true,
    // 多个测试文件共享同一个内存数据库，串行执行避免互相踩数据
    fileParallelism: false,
  },
});
