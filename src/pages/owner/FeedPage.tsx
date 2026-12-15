import FeedView from '@/components/feed/FeedView';
import { useAuth } from '@/contexts/auth-context';

export default function OwnerFeedPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <FeedView
      currentUser={user}
      title="动态"
      description="团体里的小狗在分享什么"
    />
  );
}
