import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { ConsumptionDataPoint, Stats } from "@/lib/types";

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

export function parseCSV(csvText: string): ConsumptionDataPoint[] {
    const lines = csvText.trim().split(/\r?\n/);
    const headerLine = lines.shift();
    if (!headerLine) throw new Error("CSV порожній або не має заголовка.");

    const header = headerLine.split(',');
    
    const timeIndex = header.findIndex(h => h.trim().toLowerCase() === 'time');
    const consumptionIndex = header.findIndex(h => h.trim().toLowerCase().includes('consumption'));

    if (timeIndex === -1 || consumptionIndex === -1) throw new Error("CSV повинен мати стовпці 'time' та 'consumption'");

    return lines.map(line => {
        const values = line.split(',');
        return {
            time: values[timeIndex]?.trim(),
            consumption: parseFloat(values[consumptionIndex]),
        };
    }).filter(d => d.time && !isNaN(d.consumption));
}
