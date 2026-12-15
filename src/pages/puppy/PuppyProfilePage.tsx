import PageHeader from '@/components/common/PageHeader';
import AccountInfo from '@/components/profile/AccountInfo';
import PuppyBindingSection from '@/components/pairs/PuppyBindingSection';
import LoadingScreen from '@/components/common/LoadingScreen';
import { useAuth } from '@/contexts/auth-context';

export default function PuppyProfilePage() {
  const { user } = useAuth();

  return (
    <div>
      <PageHeader title="我的" description="账户资料与绑定关系" />
      {user ? (
        <div className="mt-4 space-y-4">
          <PuppyBindingSection user={user} />
          <AccountInfo user={user} />
        </div>
      ) : (
        <LoadingScreen />
      )}
    </div>
  );
}
