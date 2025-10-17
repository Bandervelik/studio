import type { Appliance as ApplianceType } from '@/lib/types';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { memo } from 'react';

interface ApplianceProps {
  appliance: ApplianceType;
  onToggle: (id: string) => void;
}

const ApplianceComponent = ({ appliance, onToggle }: ApplianceProps) => {
  const Icon = appliance.icon;
  const isOn = appliance.status === 'on';

  return (
    <TooltipProvider>
      <Tooltip delayDuration={100}>
        <TooltipTrigger asChild>
          <button
            onClick={() => onToggle(appliance.id)}
            className={cn(
              "relative flex flex-col items-center gap-1 rounded-lg p-2 transition-colors duration-300 w-20 h-20 md:w-24 md:h-24 justify-center border",
              isOn ? "bg-primary/20 text-primary-foreground border-primary/50" : "bg-muted/50 hover:bg-muted border-transparent"
            )}
            aria-label={`Перемкнути ${appliance.name}`}
          >
            {isOn && <div className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-accent animate-glow" />}
            <Icon className={cn("h-7 w-7 md:h-8 md:w-8", isOn ? "text-primary" : "text-muted-foreground")} />
            <span className="text-xs text-center truncate w-full px-1">{appliance.name}</span>
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <p className="font-semibold">{appliance.name}</p>
          <p>Потужність: {appliance.wattage} Вт</p>
          <p>Статус: <span className={cn('font-medium', isOn ? 'text-accent' : 'text-muted-foreground')}>{isOn ? 'увімкнено' : 'вимкнено'}</span></p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export const Appliance = memo(ApplianceComponent);
