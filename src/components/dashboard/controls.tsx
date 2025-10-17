"use client";

import { useState, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Play, Pause, RefreshCw, Upload } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';

interface ControlsProps {
  onFileUpload: (file: File) => void;
  onManualDataSubmit: (text: string) => void;
  simulationRunning: boolean;
  onToggleSimulation: () => void;
  simulationSpeed: number;
  onSetSimulationSpeed: (speed: number) => void;
  onResetSimulation: () => void;
}

export function Controls({
  onFileUpload,
  onManualDataSubmit,
  simulationRunning,
  onToggleSimulation,
  simulationSpeed,
  onSetSimulationSpeed,
  onResetSimulation,
}: ControlsProps) {
  const [manualData, setManualData] = useState('time,consumption\n00:00,0.5\n01:00,0.4');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
  }, [onFileUpload]);
  
  const speeds = [1, 10, 60, 100];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Controls</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="simulation">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="simulation">Simulation</TabsTrigger>
            <TabsTrigger value="analysis">Data Analysis</TabsTrigger>
          </TabsList>
          <TabsContent value="simulation" className="mt-4">
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Control the time flow and see how your choices impact energy usage in real-time.</p>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                   <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button onClick={onToggleSimulation} size="icon" variant="outline">
                                {simulationRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent><p>{simulationRunning ? 'Pause' : 'Play'} Simulation</p></TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button onClick={onResetSimulation} size="icon" variant="ghost">
                                <RefreshCw className="h-4 w-4" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent><p>Reset Simulation</p></TooltipContent>
                    </Tooltip>
                   </TooltipProvider>
                </div>
                <div className="flex items-center gap-2 rounded-md bg-muted p-1">
                   {speeds.map(speed => (
                       <Button 
                         key={speed}
                         variant={simulationSpeed === speed ? "secondary" : "ghost"}
                         size="sm"
                         onClick={() => onSetSimulationSpeed(speed)}
                         className="h-7"
                       >
                         {speed}x
                       </Button>
                   ))}
                </div>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="analysis" className="mt-4">
             <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="csv-upload">Upload Consumption Data (CSV)</Label>
                    <div className="flex gap-2">
                        <Input id="csv-upload" type="file" accept=".csv" ref={fileInputRef} onChange={handleFileChange} className="hidden"/>
                        <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="w-full justify-start">
                            <Upload className="mr-2 h-4 w-4" />
                            Choose File
                        </Button>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="manual-data">Or Paste Data Manually</Label>
                    <Textarea id="manual-data" value={manualData} onChange={(e) => setManualData(e.target.value)} placeholder="time,consumption..." rows={3}/>
                    <Button onClick={() => onManualDataSubmit(manualData)} className="w-full">Analyze Manual Data</Button>
                </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
