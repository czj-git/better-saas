import { Suspense } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { RouteGuard } from '@/components/route-guard';
import { getThemePage } from '@/themes';

function ModelsPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export default async function ModelsPageRoute() {
  const { ModelsPage } = await getThemePage('models');
  return (
    <RouteGuard requireAdmin>
      <Suspense fallback={<ModelsPageSkeleton />}>
        <ModelsPage />
      </Suspense>
    </RouteGuard>
  );
}
