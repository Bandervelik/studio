"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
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
  const [simulationTime, setSimulationTime] = useState(() => new Date());
  const [simulationSpeed, setSimulationSpeed] = useState(1);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (simulationRunning) {
      interval = setInterval(() => {
        setSimulationTime(prev => new Date(prev.getTime() + 3600000 * simulationSpeed));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [simulationRunning, simulationSpeed]);

  useEffect(() => {
    if (!simulationRunning) return;

    const activeAppliances = appliances.filter(a => a.status === 'on');
    const currentWattage = activeAppliances.reduce((acc, a) => acc + a.wattage, 0);
    const consumptionKWh = (currentWattage * simulationSpeed) / 1000;

    const newTime = new Date(simulationTime).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', hour12: false });
    
    setConsumptionData(prev => {
        const existingIndex = prev.findIndex(p => p.time === newTime);
        let newData = [...prev];

        if (existingIndex !== -1) {
            newData[existingIndex] = { ...newData[existingIndex], consumption: newData[existingIndex].consumption + consumptionKWh };
        } else {
            newData.push({ time: newTime, consumption: consumptionKWh });
        }

        if(newData.length > 24) {
            newData = newData.slice(newData.length - 24);
        }
        
        return newData.sort((a,b) => a.time.localeCompare(b.time));
    });

  }, [simulationTime, simulationRunning, appliances, simulationSpeed]);
  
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
    setSimulationTime(new Date());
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
