import type { Appliance as ApplianceType, Room } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Appliance } from './appliance';

interface HousePlanProps {
  appliances: ApplianceType[];
  onToggle: (id: string) => void;
}

const rooms: { id: Room; name: string }[] = [
    { id: 'living-room', name: 'Вітальня' },
    { id: 'kitchen', name: 'Кухня' },
    { id: 'bedroom', name: 'Спальня' },
    { id: 'office', name: 'Офіс' },
];

export function HousePlan({ appliances, onToggle }: HousePlanProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Інтерактивний будинок</CardTitle>
        <CardDescription>Натисніть на прилад, щоб увімкнути або вимкнути його.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 rounded-lg border bg-muted/30 p-4 min-h-[400px] lg:min-h-[550px]">
          {rooms.map(room => (
            <div key={room.id} className="relative rounded-lg border-2 border-dashed border-border bg-background/50 p-4">
              <h3 className="absolute -top-3 left-3 bg-muted/30 px-1 text-sm font-medium text-muted-foreground">{room.name}</h3>
              <div className="flex flex-wrap items-start justify-center gap-2 md:gap-4 pt-4">
                {appliances.filter(a => a.room === room.id).map(appliance => (
                  <Appliance key={appliance.id} appliance={appliance} onToggle={onToggle} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
