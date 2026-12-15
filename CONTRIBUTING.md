# 参与开发

1. Fork 仓库并从自己的分支提交 PR。
2. 提交前运行：
   ```bash
   npm run typecheck
   npm test
   npm run test:api
   npm run check:secrets
   ```
3. 不要提交 `.env`、`data/`、`*.keystore`、`android/keystore*.properties`、APK 或带真实用户信息的截图。
4. 修改涉及界面时，附上 390×844 左右的截图；涉及接口时，说明请求/响应变化和兼容性。
5. 本项目使用 AGPL-3.0，提交即表示同意按该许可证发布。
