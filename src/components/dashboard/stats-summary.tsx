import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Zap, BarChart } from 'lucide-react';
import type { Stats } from '@/lib/types';
import { Skeleton } from '../ui/skeleton';

interface StatsSummaryProps {
  stats: Stats | null;
}

const StatItem = ({ icon: Icon, label, value, unit }: { icon: React.ElementType, label: string, value: string, unit: string }) => (
    <div className="flex items-start gap-3">
        <div className="p-2 rounded-md bg-muted">
            <Icon className="h-5 w-5 text-muted-foreground" />
        </div>
        <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-lg font-bold">{value} <span className="text-sm font-normal text-muted-foreground">{unit}</span></p>
        </div>
    </div>
);

const StatSkeleton = () => (
    <div className="flex items-start gap-3">
        <Skeleton className="h-9 w-9 rounded-md" />
        <div className='space-y-1'>
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-6 w-20" />
        </div>
    </div>
)

export function StatsSummary({ stats }: StatsSummaryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Статистика</CardTitle>
        <CardDescription>Ваше споживання з першого погляду.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-y-6 gap-x-4">
        {stats ? (
          <>
            <StatItem icon={Zap} label="Загалом" value={stats.total.toFixed(2)} unit="кВт·год" />
            <StatItem icon={BarChart} label="Середнє" value={stats.mean.toFixed(2)} unit="кВт·год" />
            <StatItem icon={TrendingUp} label="Пік" value={stats.max.toFixed(2)} unit="кВт·год" />
            <StatItem icon={TrendingDown} label="Найнижче" value={stats.min.toFixed(2)} unit="кВт·год" />
          </>
        ) : (
          <>
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
          </>
        )}
      </CardContent>
    </Card>
  );
}
