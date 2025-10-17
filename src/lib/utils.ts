import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { ConsumptionDataPoint, DailyConsumption, Stats } from "@/lib/types";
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
        if (header.length === 2 && !isNaN(parseFloat(lines[0].split(',')[1]))) {
            dateIndex = -1; // Assume single day if only time and consumption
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
            // Try parsing multiple date formats
            const dateStr = values[dateIndex].trim();
            currentDate = parse(dateStr, 'yyyy-MM-dd', new Date());
            if (isNaN(currentDate.getTime())) {
                currentDate = parse(dateStr, 'dd.MM.yyyy', new Date());
            }
             if (isNaN(currentDate.getTime())) {
                return; // Skip if date is unparseable
            }
            currentDate = startOfDay(currentDate);
        } else {
            currentDate = today;
        }

        if (!firstDate) {
            firstDate = currentDate;
        }

        const dateKey = format(currentDate, 'yyyy-MM-dd');
        
        if (!dailyData[dateKey]) {
            dailyData[dateKey] = [];
        }

        dailyData[dateKey].push({
            time: time,
            consumption: consumption,
        });
    });

    // Sort each day's data by time
    Object.keys(dailyData).forEach(dateKey => {
        dailyData[dateKey].sort((a, b) => a.time.localeCompare(b.time));
    });

    return { dailyData, firstDate };
}
