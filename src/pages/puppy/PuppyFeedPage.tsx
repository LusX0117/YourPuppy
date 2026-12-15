import FeedView from '@/components/feed/FeedView';
import { useAuth } from '@/contexts/auth-context';

export default function PuppyFeedPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <FeedView
      currentUser={user}
      title="动态"
      description="和主人、伙伴们分享今天"
    />
  );
}
