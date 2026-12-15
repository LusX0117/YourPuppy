import { Routes, Route } from 'react-router-dom';
import AndroidBackHandler from '@/components/system/AndroidBackHandler';
import Layout from '@/components/Layout';
import RequireRole from '@/routes/RequireRole';
import RequireAuth from '@/routes/RequireAuth';
import EntryRedirect from '@/routes/EntryRedirect';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import RestoreAccountPage from '@/pages/auth/RestoreAccountPage';
import BlockedUsersPage from '@/pages/safety/BlockedUsersPage';
import UserProfilePage from '@/pages/safety/UserProfilePage';
import OwnerHomePage from '@/pages/owner/OwnerHomePage';
import MembersPage from '@/pages/owner/MembersPage';
import OwnerStorePage from '@/pages/owner/StorePage';
import OwnerChatPage from '@/pages/owner/ChatPage';
import OwnerFeedPage from '@/pages/owner/FeedPage';
import OwnerProfilePage from '@/pages/owner/ProfilePage';
import PuppyHomePage from '@/pages/puppy/PuppyHomePage';
import PuppyStorePage from '@/pages/puppy/PuppyStorePage';
import PuppyChatPage from '@/pages/puppy/PuppyChatPage';
import PuppyFeedPage from '@/pages/puppy/PuppyFeedPage';
import PuppyProfilePage from '@/pages/puppy/PuppyProfilePage';
import StorageSettingsPage from '@/pages/settings/StorageSettingsPage';
import ServerSettingsPage from '@/pages/settings/ServerSettingsPage';
import SearchPage from '@/pages/search/SearchPage';
import NotFoundPage from '@/pages/NotFoundPage/NotFoundPage';

export default function App() {
  return (
    <>
      <AndroidBackHandler />
      <Routes>
      <Route element={<Layout />}>
        <Route index element={<EntryRedirect />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        <Route element={<RequireAuth allowDeleting />}>
          <Route path="restore-account" element={<RestoreAccountPage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route path="users/:id" element={<UserProfilePage />} />
          <Route path="blocks" element={<BlockedUsersPage />} />
          <Route path="settings/storage" element={<StorageSettingsPage />} />
          <Route path="settings/server" element={<ServerSettingsPage />} />
          <Route path="search" element={<SearchPage />} />
        </Route>

        <Route element={<RequireRole role="owner" />}>
          <Route path="owner" element={<OwnerHomePage />} />
          <Route path="owner/members" element={<MembersPage />} />
          <Route path="owner/store" element={<OwnerStorePage />} />
          <Route path="owner/chat" element={<OwnerChatPage />} />
          <Route path="owner/feed" element={<OwnerFeedPage />} />
          <Route path="owner/profile" element={<OwnerProfilePage />} />
        </Route>

        <Route element={<RequireRole role="puppy" />}>
          <Route path="puppy" element={<PuppyHomePage />} />
          <Route path="puppy/store" element={<PuppyStorePage />} />
          <Route path="puppy/chat" element={<PuppyChatPage />} />
          <Route path="puppy/feed" element={<PuppyFeedPage />} />
          <Route path="puppy/profile" element={<PuppyProfilePage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </>
  );
}
