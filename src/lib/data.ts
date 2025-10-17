import type { Appliance } from '@/lib/types';
import { Tv, Refrigerator, Lamp, Microwave, Laptop, Coffee, Fan, WashingMachine } from 'lucide-react';

export const initialAppliances: Appliance[] = [
  { id: 'tv-1', name: 'Телевізор', wattage: 150, status: 'off', icon: Tv, room: 'living-room' },
  { id: 'light-1', name: 'Освітлення', wattage: 60, status: 'off', icon: Lamp, room: 'living-room' },
  { id: 'fan-1', name: 'Вентилятор', wattage: 75, status: 'off', icon: Fan, room: 'living-room' },
  
  { id: 'fridge-1', name: 'Холодильник', wattage: 200, status: 'on', icon: Refrigerator, room: 'kitchen' },
  { id: 'microwave-1', name: 'Мікрохвильовка', wattage: 1200, status: 'off', icon: Microwave, room: 'kitchen' },
  { id: 'coffee-1', name: 'Кавоварка', wattage: 900, status: 'off', icon: Coffee, room: 'kitchen' },

  { id: 'light-2', name: 'Освітлення', wattage: 40, status: 'off', icon: Lamp, room: 'bedroom' },
  { id: 'wash-1', name: 'Пральна машина', wattage: 2000, status: 'off', icon: WashingMachine, room: 'bedroom' },

  { id: 'laptop-1', name: 'Ноутбук', wattage: 65, status: 'off', icon: Laptop, room: 'office' },
  { id: 'light-3', name: 'Настільна лампа', wattage: 25, status: 'off', icon: Lamp, room: 'office' },
];
