"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from "@/components/ui/chart"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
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
    const hourlyData = useMemo(() => {
        const hourly: { [hour: string]: number } = {};
        // Ініціалізуємо всі години нулями
        for (let i = 0; i < 24; i++) {
          const hourString = i.toString().padStart(2, '0') + ":00";
          hourly[hourString] = 0;
        }

        // Підсумовуємо споживання за кожну годину
        data.forEach(point => {
            const hour = point.time.substring(0, 2);
            const hourKey = `${hour}:00`;
            if (hourly.hasOwnProperty(hourKey)) {
                hourly[hourKey] += point.consumption;
            }
        });
        
        return Object.entries(hourly).map(([time, consumption]) => ({
            time: time,
            consumption: consumption
        }));
    }, [data]);

    const isDateDisabled = (date: Date) => {
        const dateString = format(date, 'yyyy-MM-dd');
        return !availableDates.some(d => format(d, 'yyyy-MM-dd') === dateString);
    }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
                 <CardTitle>Споживання з часом</CardTitle>
                 <CardDescription>Погодинне використання енергії за обраний день.</CardDescription>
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
        {hourlyData.length > 0 ? (
             <ChartContainer config={chartConfig} className="h-[250px] w-full">
                <AreaChart
                    accessibilityLayer
                    data={hourlyData}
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
                        tickFormatter={(value) => value.slice(0, 5)}
                        interval={2} // Show a tick every 3 hours for less clutter
                    />
                    <YAxis
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tickFormatter={(value) => `${value.toFixed(2)}`}
                        domain={[0, 'dataMax + 0.1']}
                    />
                    <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent indicator="line" formatter={(value, name, props) => {
                            if (typeof value === 'number') {
                                return `${value.toFixed(3)} кВт·год`
                            }
                            return value;
                        }} />}
                    />
                    <defs>
                        <linearGradient id="fillConsumption" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--color-consumption)" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="var(--color-consumption)" stopOpacity={0.1} />
                        </linearGradient>
                    </defs>
                    <Area
                        dataKey="consumption"
                        type="natural"
                        fill="url(#fillConsumption)"
                        stroke="var(--color-consumption)"
                        stackId="a"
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
