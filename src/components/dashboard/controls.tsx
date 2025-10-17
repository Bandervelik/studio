"use client";

import { useState, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Play, Pause, RefreshCw, Upload, Clock } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';

interface ControlsProps {
  onFileUpload: (file: File) => void;
  onManualDataSubmit: (text: string) => void;
  simulationRunning: boolean;
  onToggleSimulation: () => void;
  simulationSpeed: number;
  onSetSimulationSpeed: (speed: number) => void;
  onResetSimulation: () => void;
  simulationTime: Date;
}

export function Controls({
  onFileUpload,
  onManualDataSubmit,
  simulationRunning,
  onToggleSimulation,
  simulationSpeed,
  onSetSimulationSpeed,
  onResetSimulation,
  simulationTime,
}: ControlsProps) {
  const [manualData, setManualData] = useState('date,time,consumption_kWh\n2023-10-26,00:00,0.5\n2023-10-26,01:00,0.4');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  }, [onFileUpload]);
  
  const speeds = [
    { value: 1, label: '1х' },
    { value: 30, label: '30х' },
    { value: 60, label: '1г' },
    { value: 180, label: '3г' },
    { value: 360, label: '6г' },
    { value: 720, label: '12г' }
  ];

  const getTooltipForSpeed = (speed: number) => {
    if (speed < 60) return `${speed} хвилин(а) за секунду`;
    const hours = speed / 60;
    return `${hours} годин(а) за секунду`;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Керування</CardTitle>
        <CardDescription>Керуйте симуляцією та аналізом даних.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="simulation">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="simulation">Симуляція</TabsTrigger>
            <TabsTrigger value="analysis">Аналіз даних</TabsTrigger>
          </TabsList>
          <TabsContent value="simulation" className="mt-4">
            <div className="space-y-4">
               <div className="flex items-center justify-center rounded-lg bg-muted p-2 text-center">
                    <Clock className="mr-2 h-5 w-5 text-muted-foreground" />
                    <p className="text-sm font-medium text-muted-foreground">
                        Час симуляції: <span className="font-bold text-foreground">{format(simulationTime, 'dd MMMM yyyy, HH:mm', { locale: uk })}</span>
                    </p>
               </div>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                   <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button onClick={onToggleSimulation} size="icon" variant="outline">
                                {simulationRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent><p>{simulationRunning ? 'Пауза' : 'Відтворити'} симуляцію</p></TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button onClick={onResetSimulation} size="icon" variant="ghost">
                                <RefreshCw className="h-4 w-4" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent><p>Скинути симуляцію</p></TooltipContent>
                    </Tooltip>
                   </TooltipProvider>
                </div>
                <div className="flex items-center gap-1 rounded-md bg-muted p-1">
                   <TooltipProvider>
                    {speeds.map(speed => (
                       <Tooltip key={speed.value}>
                           <TooltipTrigger asChild>
                             <Button 
                               variant={simulationSpeed === speed.value ? "secondary" : "ghost"}
                               size="sm"
                               onClick={() => onSetSimulationSpeed(speed.value)}
                               className="h-7 px-2"
                             >
                               {speed.label}
                             </Button>
                           </TooltipTrigger>
                           <TooltipContent><p>{getTooltipForSpeed(speed.value)}</p></TooltipContent>
                       </Tooltip>
                   ))}
                   </TooltipProvider>
                </div>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="analysis" className="mt-4">
             <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="csv-upload">Завантажити дані про споживання (CSV)</Label>
                    <div className="flex gap-2">
                        <Input id="csv-upload" type="file" accept=".csv" ref={fileInputRef} onChange={handleFileChange} className="hidden"/>
                        <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="w-full justify-start">
                            <Upload className="mr-2 h-4 w-4" />
                            Вибрати файл
                        </Button>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="manual-data">Або вставте дані вручну</Label>
                    <Textarea id="manual-data" value={manualData} onChange={(e) => setManualData(e.target.value)} placeholder="дата,час,споживання..." rows={3}/>
                    <Button onClick={() => onManualDataSubmit(manualData)} className="w-full">Аналізувати введені дані</Button>
                </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
