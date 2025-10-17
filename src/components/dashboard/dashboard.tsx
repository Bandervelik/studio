"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { Appliance, ConsumptionDataPoint, Stats } from '@/lib/types';
import { initialAppliances } from '@/lib/data';
import { calculateStats, parseCSV } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

import { HousePlan } from './house-plan';
import { Controls } from './controls';
import { ConsumptionChart } from './consumption-chart';
import { StatsSummary } from './stats-summary';
import { ApplianceContribution } from './appliance-contribution';
import { EfficiencyRecommendations } from './efficiency-recommendations';

export function Dashboard() {
  const [appliances, setAppliances] = useState<Appliance[]>(initialAppliances);
  const [consumptionData, setConsumptionData] = useState<ConsumptionDataPoint[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  
  const { toast } = useToast();

  const [simulationRunning, setSimulationRunning] = useState(false);
  const [simulationTime, setSimulationTime] = useState(() => new Date(new Date().setHours(0, 0, 0, 0)));
  const [simulationSpeed, setSimulationSpeed] = useState(1);
  const simulationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastUpdateTimeRef = useRef<number>(Date.now());


  const runSimulationStep = useCallback(() => {
    const now = Date.now();
    const deltaTime = (now - lastUpdateTimeRef.current) / 1000; // time in seconds
    lastUpdateTimeRef.current = now;

    setSimulationTime(prev => new Date(prev.getTime() + (deltaTime * simulationSpeed * 60 * 1000)));
  }, [simulationSpeed]);


  useEffect(() => {
    if (simulationRunning) {
      lastUpdateTimeRef.current = Date.now();
      simulationTimerRef.current = setInterval(runSimulationStep, 1000);
    } else {
      if (simulationTimerRef.current) {
        clearInterval(simulationTimerRef.current);
      }
    }
    return () => {
      if (simulationTimerRef.current) {
        clearInterval(simulationTimerRef.current);
      }
    };
  }, [simulationRunning, runSimulationStep]);


  useEffect(() => {
    // This effect runs when simulationTime changes
    const activeAppliances = appliances.filter(a => a.status === 'on');
    const currentWattage = activeAppliances.reduce((acc, a) => acc + a.wattage, 0);
    // Consumption is calculated per hour. Since the simulation step is 1 minute, we divide by 60.
    const consumptionKWh = (currentWattage * (simulationSpeed / 60)) / 1000;

    const newTime = simulationTime.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', hour12: false });
    
    setConsumptionData(prev => {
        const existingIndex = prev.findIndex(p => p.time === newTime);
        let newData = [...prev];

        if (existingIndex !== -1) {
            // Update existing data point
            const updatedPoint = { ...newData[existingIndex], consumption: newData[existingIndex].consumption + consumptionKWh };
            newData[existingIndex] = updatedPoint;
        } else {
            // Add new data point and keep it sorted
            newData.push({ time: newTime, consumption: consumptionKWh });
            newData.sort((a,b) => a.time.localeCompare(b.time));
        }

        // Keep only the last 24 hours (1440 minutes / 1-minute intervals)
        if(newData.length > 1440) {
            newData = newData.slice(newData.length - 1440);
        }
        
        return newData;
    });

  }, [simulationTime, appliances, simulationSpeed]);
  
  useEffect(() => {
    if (consumptionData.length > 0) {
      setStats(calculateStats(consumptionData.map(d => d.consumption)));
    } else {
      setStats(null);
    }
  }, [consumptionData]);

  const handleToggleAppliance = useCallback((id: string) => {
    setAppliances(prev =>
      prev.map(appliance =>
        appliance.id === id
          ? { ...appliance, status: appliance.status === 'on' ? 'off' : 'on' }
          : appliance
      )
    );
  }, []);
  
  const handleFileUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const data = parseCSV(text);
        setConsumptionData(data);
        setSimulationRunning(false);
        toast({ title: "Успіх", description: "Дані про споживання успішно завантажено." });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Не вдалося розпізнати CSV файл.";
        toast({ variant: "destructive", title: "Помилка", description: message });
      }
    };
    reader.readAsText(file);
  }, [toast]);

  const handleManualData = useCallback((text: string) => {
    try {
        const data = parseCSV(text);
        setConsumptionData(data);
        setSimulationRunning(false);
        toast({ title: "Успіх", description: "Дані про споживання успішно завантажено." });
    } catch(error) {
        const message = error instanceof Error ? error.message : "Неправильний формат введених даних.";
        toast({ variant: "destructive", title: "Помилка", description: message });
    }
  }, [toast]);

  const handleResetSimulation = useCallback(() => {
    setConsumptionData([]);
    setSimulationTime(new Date(new Date().setHours(0, 0, 0, 0)));
    setSimulationRunning(false);
  }, []);


  const consumptionDataString = useMemo(() => {
    return `time,consumption_kWh\n` + consumptionData.map(d => `${d.time},${d.consumption.toFixed(4)}`).join('\n');
  }, [consumptionData]);
  
  const applianceList = useMemo(() => appliances.map(a => a.name), [appliances]);

  return (
    <div className="grid gap-4 md:gap-8 lg:grid-cols-3 xl:grid-cols-4">
      <div className="lg:col-span-2 xl:col-span-2">
        <HousePlan appliances={appliances} onToggle={handleToggleAppliance} />
      </div>

      <div className="lg:col-span-1 xl:col-span-2 flex flex-col gap-4 md:gap-8">
        <Controls 
          onFileUpload={handleFileUpload}
          onManualDataSubmit={handleManualData}
          simulationRunning={simulationRunning}
          onToggleSimulation={() => setSimulationRunning(p => !p)}
          simulationSpeed={simulationSpeed}
          onSetSimulationSpeed={setSimulationSpeed}
          onResetSimulation={handleResetSimulation}
        />
        
        <div className="grid gap-4 md:gap-8 sm:grid-cols-2">
          <StatsSummary stats={stats} />
          <ApplianceContribution energyData={consumptionDataString} appliances={applianceList} />
        </div>

        <ConsumptionChart data={consumptionData} />
        
        <EfficiencyRecommendations
          consumptionData={consumptionDataString}
          totalEnergyCost={stats?.total ?? 0}
        />
      </div>
    </div>
  );
}
