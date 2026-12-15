/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly MIAODA_CLIENT_BASE_PATH: string;
  readonly VITE_FEEDBACK_URL?: string;
  readonly VITE_FEEDBACK_KEY?: string;
  readonly VITE_APP_FLAVOR?: string;
  readonly VITE_APP_VERSION?: string;
  readonly VITE_APP_PACKAGE?: string;
}
