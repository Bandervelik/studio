import type { LucideIcon } from 'lucide-react';

export type Room = 'living-room' | 'kitchen' | 'bedroom' | 'office';

export interface Appliance {
  id: string;
  name: string;
  wattage: number; // in watts
  status: 'on' | 'off';
  icon: LucideIcon;
  room: Room;
}

export interface ConsumptionDataPoint {
  time: string; // e.g., "00:00", "01:00"
  consumption: number; // in kWh
}

export type DailyConsumption = {
    [date: string]: ConsumptionDataPoint[]; // date is YYYY-MM-DD
}

export interface Stats {
  mean: number;
  median: number;
  min: number;
  max: number;
  stdDev: number;
  total: number;
}
