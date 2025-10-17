"use client";

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pie, PieChart, Cell } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartConfig } from '@/components/ui/chart';
import { applianceContributionAnalysis, type ApplianceContributionAnalysisOutput } from '@/ai/flows/appliance-contribution-analysis';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Sparkles } from 'lucide-react';

const chartConfig = {
  contribution: {
    label: 'Внесок',
  },
} satisfies ChartConfig;

interface ApplianceContributionProps {
  energyData: string;
  appliances: string[];
}

export function ApplianceContribution({ energyData, appliances }: ApplianceContributionProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApplianceContributionAnalysisOutput | null>(null);
  const { toast } = useToast();

  const handleAnalysis = async () => {
    if (energyData.split(/\r?\n/).length < 3) {
      toast({ variant: 'destructive', title: 'Недостатньо даних', description: 'Будь ласка, симулюйте або завантажте більше даних про енергію перед аналізом.' });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const output = await applianceContributionAnalysis({ energyData, appliances });
      setResult(output);
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Аналіз не вдався', description: 'Не вдалося проаналізувати внесок приладу.' });
    } finally {
      setLoading(false);
    }
  };
  
  const chartData = useMemo(() => {
    return result?.map((item, index) => ({ name: item.appliance, value: item.percentage, fill: `hsl(var(--chart-${(index % 5) + 1}))` })) ?? [];
  }, [result]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Внесок приладів</CardTitle>
        <CardDescription>Розподіл споживання енергії за приладами.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        {result ? (
          <ChartContainer config={chartConfig} className="mx-auto aspect-square h-[200px]">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel formatter={(value) => typeof value === 'number' ? `${value.toFixed(1)}%` : value}/>} />
              <Pie 
                data={chartData} 
                dataKey="value" 
                nameKey="name" 
                cx="50%" 
                cy="50%" 
                outerRadius={80} 
                labelLine={false} 
                label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                    const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
                    const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));
                    if (percent < 0.05) return null;
                    return (
                    <text x={x} y={y} textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-xs font-bold fill-popover-foreground">
                        {`${(percent * 100).toFixed(0)}%`}
                    </text>
                    );
                }}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
        ) : (
          <div className="h-[200px] flex items-center justify-center text-center text-muted-foreground text-sm p-4">
            {loading ? <Loader2 className="h-8 w-8 animate-spin" /> : 'Натисніть "Аналізувати", щоб побачити розподіл споживання.'}
          </div>
        )}
        <Button onClick={handleAnalysis} disabled={loading} className="w-full">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
          Аналізувати внесок
        </Button>
      </CardContent>
    </Card>
  );
}
