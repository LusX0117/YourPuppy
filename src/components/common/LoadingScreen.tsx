import { Spinner } from '@/components/ui/spinner';

export default function LoadingScreen() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner className="h-5 w-5 text-primary" />
    </div>
  );
}
