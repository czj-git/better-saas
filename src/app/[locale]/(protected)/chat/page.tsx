import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { RouteGuard } from '@/components/route-guard';
import { getThemePage } from '@/themes';

function ChatPageSkeleton() {
  return (
    <div className="flex h-[calc(100vh-4rem)] -m-6">
      <div className="w-64 border-r p-4 space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex-1 p-4 space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-16 w-3/4 ml-auto" />
              <Skeleton className="h-24 w-3/4" />
            </div>
          ))}
        </div>
        <div className="border-t p-4">
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}

export default async function ChatPageRoute() {
  const { ChatPage } = await getThemePage('chat');
  return (
    <RouteGuard>
      <Suspense fallback={<ChatPageSkeleton />}>
        <ChatPage />
      </Suspense>
    </RouteGuard>
  );
}
