"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from "@/components/ui/chart"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, Tooltip as RechartsTooltip } from "recharts"
import type { ConsumptionDataPoint } from "@/lib/types";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';

const chartConfig = {
  consumption: {
    label: "Споживання (кВт·год)",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig

interface ConsumptionChartProps {
    data: ConsumptionDataPoint[];
    selectedDate: Date;
    onDateChange: (date: Date | undefined) => void;
    availableDates: Date[];
}

export function ConsumptionChart({ data, selectedDate, onDateChange, availableDates }: ConsumptionChartProps) {
    const isDateDisabled = (date: Date) => {
        const startOfQueryDate = new Date(date);
        startOfQueryDate.setHours(0, 0, 0, 0);

        return !availableDates.some(d => {
            const startOfAvailableDate = new Date(d);
            startOfAvailableDate.setHours(0, 0, 0, 0);
            return startOfAvailableDate.getTime() === startOfQueryDate.getTime();
        });
    }
    
    const chartData = useMemo(() => {
        let cumulativeConsumption = 0;
        const processedData = data.map(point => {
            cumulativeConsumption += point.consumption;
            return {
                time: point.time,
                cumulativeConsumption: cumulativeConsumption,
            };
        });
        return processedData;
    }, [data]);

    const ticks = useMemo(() => {
      // Generate ticks for every 3 hours: 00:00, 03:00, 06:00, etc.
      const tickTimes = [];
      for (let i = 0; i < 24; i += 3) {
        tickTimes.push(`${i.toString().padStart(2, '0')}:00`);
      }
      return tickTimes;
    }, []);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
                 <CardTitle>Споживання з часом</CardTitle>
                 <CardDescription>Похвилинне використання енергії за обраний день.</CardDescription>
            </div>
            <Popover>
                <PopoverTrigger asChild>
                    <Button
                        variant={"outline"}
                        className="w-full sm:w-auto justify-start text-left font-normal"
                    >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        <span>{format(selectedDate, 'PPP', { locale: uk })}</span>
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                    <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={onDateChange}
                        initialFocus
                        locale={uk}
                        disabled={isDateDisabled}
                    />
                </PopoverContent>
            </Popover>
        </div>
       
      </CardHeader>
      <CardContent>
        {chartData.length > 0 ? (
             <ChartContainer config={chartConfig} className="h-[250px] w-full">
                <AreaChart
                    accessibilityLayer
                    data={chartData}
                    margin={{
                        left: 0,
                        right: 12,
                        top: 12,
                    }}
                >
                    <CartesianGrid vertical={false} />
                    <XAxis
                        dataKey="time"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        ticks={ticks}
                        tickFormatter={(value) => value.slice(0, 5)}
                        interval="preserveStartEnd"
                    />
                    <YAxis
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tickFormatter={(value) => `${value.toFixed(2)}`}
                        domain={[0, 'dataMax + 0.1']}
                        unit=" кВт·год"
                    />
                    <RechartsTooltip
                        cursor={false}
                        content={<ChartTooltipContent 
                            indicator="line" 
                            labelFormatter={(label) => `Час: ${label}`}
                            formatter={(value, name, props) => {
                                if (name === 'cumulativeConsumption') {
                                    return [`${(value as number).toFixed(4)} кВт·год`, 'Накопичено'];
                                }
                                return [value, name];
                            }} 
                        />}
                    />
                    <defs>
                        <linearGradient id="fillConsumption" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--color-consumption)" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="var(--color-consumption)" stopOpacity={0.1} />
                        </linearGradient>
                    </defs>
                    <Area
                        dataKey="cumulativeConsumption"
                        type="natural"
                        fill="url(#fillConsumption)"
                        stroke="var(--color-consumption)"
                        dot={false}
                        name="Накопичене споживання"
                    />
                </AreaChart>
            </ChartContainer>
        ) : (
            <div className="h-[250px] w-full flex items-center justify-center text-muted-foreground text-sm">
                Немає даних для відображення за цю дату.
            </div>
        )}
       
      </CardContent>
    </Card>
  )
}
