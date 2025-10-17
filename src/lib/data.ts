import type { Appliance } from '@/lib/types';
import { Tv, Refrigerator, Lamp, Microwave, Laptop, Coffee } from 'lucide-react';

export const initialAppliances: Appliance[] = [
  { id: 'tv-1', name: 'Living Room TV', wattage: 150, status: 'off', icon: Tv, room: 'living-room' },
  { id: 'light-1', name: 'Living Room Lamp', wattage: 60, status: 'off', icon: Lamp, room: 'living-room' },
  { id: 'fridge-1', name: 'Refrigerator', wattage: 200, status: 'on', icon: Refrigerator, room: 'kitchen' },
  { id: 'microwave-1', name: 'Microwave', wattage: 1200, status: 'off', icon: Microwave, room: 'kitchen' },
  { id: 'coffee-1', name: 'Coffee Maker', wattage: 900, status: 'off', icon: Coffee, room: 'kitchen' },
  { id: 'light-2', name: 'Bedroom Lamp', wattage: 40, status: 'off', icon: Lamp, room: 'bedroom' },
  { id: 'laptop-1', name: 'Laptop', wattage: 65, status: 'off', icon: Laptop, room: 'office' },
  { id: 'light-3', name: 'Desk Lamp', wattage: 25, status: 'off', icon: Lamp, room: 'office' },
];
