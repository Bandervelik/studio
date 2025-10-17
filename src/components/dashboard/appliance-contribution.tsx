"use client";

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pie, PieChart, Cell } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartConfig, ChartLegend, ChartLegendContent } from '@/components/ui/chart';
import { applianceContributionAnalysis, type ApplianceContributionAnalysisOutput } from '@/ai/flows/appliance-contribution-analysis';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ApplianceContributionProps {
  energyData: string;
  appliances: string[];
}

export function ApplianceContribution({ energyData, appliances }: ApplianceContributionProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApplianceContributionAnalysisOutput | null>(null);
  const { toast } = useToast();
  const [activeAppliance, setActiveAppliance] = useState<string | null>(null);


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
  
  const { chartData, chartConfig } = useMemo(() => {
    const data = result?.map((item, index) => ({ 
        name: item.appliance, 
        value: item.percentage, 
        fill: `hsl(var(--chart-${(index % 5) + 1}))` 
    })) ?? [];

    const config: ChartConfig = data.reduce((acc, item) => {
        acc[item.name] = { label: item.name, color: item.fill };
        return acc;
    }, {} as ChartConfig);

    return { chartData: data, chartConfig: config };
  }, [result]);

  const activeIndex = useMemo(
    () => chartData.findIndex((item) => item.name === activeAppliance),
    [activeAppliance, chartData]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Внесок приладів</CardTitle>
        <CardDescription>Розподіл споживання енергії за приладами.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        {result ? (
          <ChartContainer config={chartConfig} className="mx-auto aspect-square h-[200px]">
            <PieChart
                onMouseEnter={(_, index) => setActiveAppliance(chartData[index]?.name ?? null)}
                onMouseLeave={() => setActiveAppliance(null)}
            >
              <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel formatter={(value) => typeof value === 'number' ? `${value.toFixed(1)}%` : value}/>} />
              <Pie 
                data={chartData} 
                dataKey="value" 
                nameKey="name" 
                cx="50%" 
                cy="50%" 
                innerRadius={50}
                outerRadius={80} 
                labelLine={false} 
                activeIndex={activeIndex}
                activeShape={({ cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, payload }) => (
                    <g>
                      <text x={cx} y={cy} dy={-8} textAnchor="middle" className="text-lg font-bold fill-foreground">
                        {payload.name}
                      </text>
                      <text x={cx} y={cy} dy={12} textAnchor="middle" className="text-sm fill-muted-foreground">
                        {`${(payload.value as number).toFixed(1)}%`}
                      </text>
                      <path
                        d={
                          'M' +
                          cx +
                          ',' +
                          (cy - (outerRadius ?? 0)) +
                          'A' +
                          (outerRadius ?? 0) +
                          ',' +
                          (outerRadius ?? 0) +
                          ',0,1,1,' +
                          (cx - 0.01) +
                          ',' +
                          (cy - (outerRadius ?? 0)) +
                          'L' +
                          (cx - 0.01) +
                          ',' +
                          (cy - (innerRadius ?? 0)) +
                          'A' +
                          (innerRadius ?? 0) +
                          ',' +
                          (innerRadius ?? 0) +
                          ',0,1,0,' +
                          cx +
                          ',' +
                          (cy - (innerRadius ?? 0))
                        }
                        fill={fill}
                        stroke={fill}
                      />
                    </g>
                  )}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} className={cn(
                    "transition-opacity",
                    activeIndex !== -1 && activeIndex !== index ? "opacity-50" : "opacity-100"
                  )}/>
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
        ) : (
          <div className="h-[200px] flex items-center justify-center text-center text-muted-foreground text-sm p-4">
            {loading ? <Loader2 className="h-8 w-8 animate-spin" /> : 'Натисніть "Аналізувати", щоб побачити розподіл споживання.'}
          </div>
        )}
         {chartData.length > 0 && (
            <ChartLegend
                content={<ChartLegendContent nameKey="name" className="flex-wrap" />}
                className="-mt-2"
            />
        )}
        <Button onClick={handleAnalysis} disabled={loading} className="w-full">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
          Аналізувати внесок
        </Button>
      </CardContent>
    </Card>
  );
}
