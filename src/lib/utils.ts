import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { DailyConsumption, Stats, ConsumptionDataPoint, MinuteConsumption } from "@/lib/types";
import { format, parse, startOfDay } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function calculateStats(data: number[]): Stats | null {
  if (data.length === 0) return null;

  const sum = data.reduce((acc, val) => acc + val, 0);
  const mean = sum / data.length;
  const sortedData = [...data].sort((a, b) => a - b);
  
  const mid = Math.floor(sortedData.length / 2);
  const median = sortedData.length % 2 !== 0 ? sortedData[mid] : (sortedData[mid - 1] + sortedData[mid]) / 2;
  
  const min = sortedData[0];
  const max = sortedData[sortedData.length - 1];
  
  const stdDev = Math.sqrt(data.map(x => Math.pow(x - mean, 2)).reduce((a, b) => a + b) / data.length);

  return {
    mean,
    median,
    min,
    max,
    stdDev,
    total: sum,
  };
}

export function parseCSV(csvText: string): { dailyData: DailyConsumption, firstDate: Date | null } {
    const lines = csvText.trim().split(/\r?\n/);
    const headerLine = lines.shift();
    if (!headerLine) throw new Error("CSV порожній або не має заголовка.");

    const header = headerLine.split(',').map(h => h.trim().toLowerCase());
    
    const timeIndex = header.findIndex(h => h === 'time' || h === 'час');
    let dateIndex = header.findIndex(h => h === 'date' || h === 'дата');
    const consumptionIndex = header.findIndex(h => h.includes('consumption') || h.includes('споживання'));

    if (timeIndex === -1 || consumptionIndex === -1) {
        // Simple heuristic: if only two columns, assume time and consumption
        if (header.length === 2) {
             dateIndex = -1;
        } else {
            throw new Error("CSV повинен мати стовпці 'time' та 'consumption'. Стовпець 'date' є необов'язковим.");
        }
    }
    
    const dailyData: DailyConsumption = {};
    let firstDate: Date | null = null;
    const today = startOfDay(new Date());

    lines.forEach(line => {
        const values = line.split(',');
        if (values.length < 2) return;

        const time = values[timeIndex]?.trim();
        const consumptionStr = values[consumptionIndex]?.trim();
        const consumption = parseFloat(consumptionStr);

        if (!time || isNaN(consumption)) return;

        let currentDate;
        if (dateIndex !== -1 && values[dateIndex]) {
            const dateStr = values[dateIndex].trim();
            // Try parsing multiple common date formats
            let parsedDate = parse(dateStr, 'yyyy-MM-dd', new Date());
            if (isNaN(parsedDate.getTime())) {
                parsedDate = parse(dateStr, 'dd.MM.yyyy', new Date());
            }
            if (isNaN(parsedDate.getTime())) {
                 parsedDate = parse(dateStr, 'MM/dd/yyyy', new Date());
            }
            if (isNaN(parsedDate.getTime())) {
                return; // Skip if date is unparseable
            }
            currentDate = startOfDay(parsedDate);
        } else {
            currentDate = today;
        }

        if (!firstDate) {
            firstDate = currentDate;
        }

        const dateKey = format(currentDate, 'yyyy-MM-dd');
        
        if (!dailyData[dateKey]) {
            dailyData[dateKey] = {};
        }
        
        const hourFromTime = time.split(':')[0];
        const hourKey = `${hourFromTime}:00`;

        // The CSV from `getConsumptionDataAsCSV` is hourly, so we distribute it over 60 minutes for granularity
        if (time.endsWith(':00')) {
             for (let i = 0; i < 60; i++) {
                const minuteTime = `${hourFromTime}:${i.toString().padStart(2, '0')}`;
                dailyData[dateKey][minuteTime] = (dailyData[dateKey][minuteTime] || 0) + consumption / 60;
            }
        } else {
            dailyData[dateKey][time] = (dailyData[dateKey][time] || 0) + consumption;
        }
    });

    return { dailyData, firstDate };
}


export function getMinuteConsumption(minuteData: MinuteConsumption): ConsumptionDataPoint[] {
    return Object.entries(minuteData).map(([time, consumption]) => ({
        time,
        consumption
    })).sort((a, b) => a.time.localeCompare(b.time));
}

// This function now aggregates to hourly for AI analysis to keep context small
export function getConsumptionDataAsCSV(minuteData: MinuteConsumption): string {
    const hourly: { [hour: string]: number } = {};

     for (let i = 0; i < 24; i++) {
        const hourString = i.toString().padStart(2, '0') + ":00";
        hourly[hourString] = 0;
    }

    for (const time in minuteData) {
        const hour = time.substring(0, 2);
        const hourKey = `${hour}:00`;
        if (hourly.hasOwnProperty(hourKey)) {
            hourly[hourKey] += minuteData[time];
        }
    }

    if(Object.keys(hourly).length === 0) return "time,consumption_kWh\n";

    const csvLines = Object.entries(hourly).map(([time, consumption]) => `${time},${consumption.toFixed(5)}`);
    return "time,consumption_kWh\n" + csvLines.join('\n');
}
