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
  if (isNaN(sum)) return null;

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
    
    let timeIndex = header.findIndex(h => h === 'time' || h === 'час');
    let dateIndex = header.findIndex(h => h === 'date' || h === 'дата');
    let consumptionIndex = header.findIndex(h => h.includes('consumption') || h.includes('споживання'));

    if (timeIndex === -1 || consumptionIndex === -1) {
        throw new Error("CSV повинен мати стовпці 'time' та 'consumption'. Стовпець 'date' є необов'язковим.");
    }
    
    const dailyData: DailyConsumption = {};
    let firstDate: Date | null = null;
    const today = startOfDay(new Date());

    lines.forEach(line => {
        const values = line.split(',');
        if (values.length < 2) return;

        const timeStr = values[timeIndex]?.trim();
        const consumptionStr = values[consumptionIndex]?.trim();
        const consumption = parseFloat(consumptionStr);

        if (!timeStr || isNaN(consumption)) return;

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
        
        // This logic assumes the CSV might be hourly or minutely.
        // We'll store it minutely. If hourly, we distribute the value.
        const timeParts = timeStr.split(':');
        const hour = timeParts[0];

        if (timeParts.length === 2 && timeParts[1] === '00') { // Likely hourly data
             const hourlyConsumption = consumption / 60; // Distribute over 60 minutes
             for (let i = 0; i < 60; i++) {
                const minuteTime = `${hour}:${i.toString().padStart(2, '0')}`;
                dailyData[dateKey][minuteTime] = (dailyData[dateKey][minuteTime] || 0) + hourlyConsumption;
            }
        } else { // Minutely data
            dailyData[dateKey][timeStr] = (dailyData[dateKey][timeStr] || 0) + consumption;
        }
    });

    return { dailyData, firstDate };
}


export function getMinuteConsumption(minuteData: MinuteConsumption): ConsumptionDataPoint[] {
    const dataPoints: ConsumptionDataPoint[] = [];
    for (let h = 0; h < 24; h++) {
        for (let m = 0; m < 60; m++) {
            const time = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
            dataPoints.push({
                time,
                consumption: minuteData[time] || 0
            });
        }
    }
    return dataPoints;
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

    if(Object.values(hourly).every(v => v === 0)) return "time,consumption_kWh\n";

    const csvLines = Object.entries(hourly).map(([time, consumption]) => `${time},${consumption.toFixed(5)}`);
    return "time,consumption_kWh\n" + csvLines.join('\n');
}
