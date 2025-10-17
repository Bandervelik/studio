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

const chartConfig = {
  consumption: {
    label: "Споживання (кВт·год)",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig

interface ConsumptionChartProps {
    data: ConsumptionDataPoint[];
}

export function ConsumptionChart({ data }: ConsumptionChartProps) {
    const chartData = useMemo(() => data.sort((a,b) => a.time.localeCompare(b.time)), [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Споживання з часом</CardTitle>
        <CardDescription>Використання енергії за останні 24 години.</CardDescription>
      </CardHeader>
      <CardContent>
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
                    tickFormatter={(value) => value.slice(0, 5)}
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
                    content={<ChartTooltipContent indicator="line" formatter={(value) => typeof value === 'number' ? value.toFixed(3) + ' кВт·год' : value} />}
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
      </CardContent>
    </Card>
  )
}
