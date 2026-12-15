import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/auth-context';
import { searchLocal, SEARCH_KIND_LABEL, type ILocalSearchResult } from '@/lib/local-search';

export default function SearchPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ILocalSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(async () => {
      if (!query.trim()) {
        setResults([]);
        setSearching(false);
        return;
      }
      setSearching(true);
      setResults(await searchLocal(query, user.role));
      setSearching(false);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, user]);

  return (
    <div className="space-y-4">
      <PageHeader title="搜索" description="只搜索已经缓存到本机的内容" />
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜聊天、动态、评论、状态…"
          className="h-11 rounded-2xl pl-9"
          autoFocus
        />
      </div>

      {!query.trim() ? (
        <p className="px-1 text-xs leading-relaxed text-muted-foreground">
          断网也能搜。这里只包含你打开过的会话、加载过的动态和评论，以及首页看过的状态。
        </p>
      ) : searching ? (
        <p className="text-sm text-muted-foreground">搜索中…</p>
      ) : results.length === 0 ? (
        <div className="glass rounded-2xl p-5 text-center">
          <p className="text-sm font-medium text-foreground">没有找到相关内容</p>
          <p className="mt-1 text-xs text-muted-foreground">换个关键词，或联网打开相关页面后再试。</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {results.map((result) => (
            <li key={`${result.kind}-${result.id}-${result.snippet}`}>
              <button
                type="button"
                onClick={() => navigate(result.path)}
                className="glass tap w-full rounded-2xl p-3 text-left"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-medium text-primary">
                    {SEARCH_KIND_LABEL[result.kind]}
                  </span>
                  <span className="truncate text-sm font-medium text-foreground">{result.title}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {result.snippet}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
