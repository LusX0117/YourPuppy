import { useMemo, useState } from 'react';
import { CheckCircle2, Loader2, PlugZap, Server } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { isInsecureHttp, normalizeServerUrl } from '@/lib/server-config';

interface ServerConfigFormProps {
  initialUrl?: string;
  initialClientKey?: string;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (value: { url: string; clientKey: string }) => void | Promise<void>;
}

type TestState = { kind: 'idle' } | { kind: 'testing' } | { kind: 'ok' } | { kind: 'fail'; message: string };

export default function ServerConfigForm({
  initialUrl = '',
  initialClientKey = '',
  submitLabel,
  busy = false,
  onSubmit,
}: ServerConfigFormProps) {
  const [url, setUrl] = useState(initialUrl);
  const [clientKey, setClientKey] = useState(initialClientKey);
  const [acceptedRisk, setAcceptedRisk] = useState(false);
  const [error, setError] = useState('');
  const [test, setTest] = useState<TestState>({ kind: 'idle' });

  const normalized = useMemo(() => {
    try {
      return normalizeServerUrl(url);
    } catch {
      return '';
    }
  }, [url]);

  const insecure = Boolean(normalized && isInsecureHttp(normalized));
  const canSubmit = Boolean(normalized) && (!insecure || acceptedRisk) && !busy;

  const testConnection = async () => {
    if (!normalized) {
      setError('请先填写正确的服务器地址');
      return;
    }
    setError('');
    setTest({ kind: 'testing' });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`${normalized}/api/health`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setTest({ kind: 'ok' });
    } catch (err) {
      const message = err instanceof Error && err.name === 'AbortError' ? '连接超时' : '连不上，请检查地址和网络';
      setTest({ kind: 'fail', message });
    } finally {
      clearTimeout(timer);
    }
  };

  const submit = () => {
    try {
      const next = normalizeServerUrl(url);
      if (isInsecureHttp(next) && !acceptedRisk) {
        setError('请先勾选“我了解明文传输风险”');
        return;
      }
      setError('');
      void onSubmit({ url: next, clientKey: clientKey.trim() });
    } catch (err) {
      setError(err instanceof Error ? err.message : '服务器地址格式不正确');
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="server-url">服务器地址</Label>
        <div className="relative">
          <Server
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="server-url"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              setTest({ kind: 'idle' });
            }}
            placeholder="https://puppy.example.com"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputMode="url"
            className="pl-9"
          />
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          填服务器根地址，不要带 <span className="font-mono">/api</span>。没有 HTTPS 时可以填 http，但传输内容不会被加密。
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="server-client-key">客户端标识（可选）</Label>
        <Input
          id="server-client-key"
          value={clientKey}
          onChange={(event) => setClientKey(event.target.value)}
          placeholder="服务器设置了 CLIENT_KEY 才需要填"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <p className="text-xs leading-relaxed text-muted-foreground">
          它只用来挡普通浏览器，不是账号密码，也不会替代登录。
        </p>
      </div>

      {insecure ? (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-900 dark:text-amber-100">
          <input
            type="checkbox"
            checked={acceptedRisk}
            onChange={(event) => setAcceptedRisk(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-amber-600"
          />
          <span>
            我了解明文传输风险：http 下账号、聊天和图片可能被同一网络里的人看到。建议只在测试或内网使用。
          </span>
        </label>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1 rounded-full" onClick={() => void testConnection()} disabled={test.kind === 'testing' || busy}>
          {test.kind === 'testing' ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <PlugZap className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          测试连接
        </Button>
        <Button type="button" className="flex-1 rounded-full" onClick={submit} disabled={!canSubmit}>
          {submitLabel}
        </Button>
      </div>

      {test.kind === 'ok' ? (
        <p className="flex items-center gap-1.5 text-sm text-emerald-600">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          服务器有响应，可以保存了
        </p>
      ) : null}
      {test.kind === 'fail' ? <p className="text-sm text-destructive">{test.message}</p> : null}
    </div>
  );
}
