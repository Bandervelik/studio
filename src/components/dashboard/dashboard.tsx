"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { Appliance, ConsumptionDataPoint, Stats, DailyConsumption } from '@/lib/types';
import { initialAppliances } from '@/lib/data';
import { calculateStats, parseCSV } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { format, startOfDay, addMinutes, isSameDay } from 'date-fns';

import { HousePlan } from './house-plan';
import { Controls } from './controls';
import { ConsumptionChart } from './consumption-chart';
import { StatsSummary } from './stats-summary';
import { ApplianceContribution } from './appliance-contribution';
import { EfficiencyRecommendations } from './efficiency-recommendations';

export function Dashboard() {
  const [appliances, setAppliances] = useState<Appliance[]>(initialAppliances);
  const [dailyConsumption, setDailyConsumption] = useState<DailyConsumption>({});
  const [stats, setStats] = useState<Stats | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
  
  const { toast } = useToast();

  const [simulationRunning, setSimulationRunning] = useState(false);
  const [simulationTime, setSimulationTime] = useState(() => startOfDay(new Date()));
  const [simulationSpeed, setSimulationSpeed] = useState(1);
  const simulationTimerRef = useRef<NodeJS.Timeout | null>(null);

  const runSimulationStep = useCallback(() => {
    setSimulationTime(prev => addMinutes(prev, 1 * simulationSpeed));
  }, [simulationSpeed]);

  useEffect(() => {
    if (simulationRunning) {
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
    const dateKey = format(simulationTime, 'yyyy-MM-dd');
    const timeKey = format(simulationTime, 'HH:mm');
    
    if (simulationRunning && !isSameDay(selectedDate, simulationTime)) {
      setSelectedDate(startOfDay(simulationTime));
    }

    const activeAppliances = appliances.filter(a => a.status === 'on');
    const currentWattage = activeAppliances.reduce((acc, a) => acc + a.wattage, 0);
    //
    // Споживання за 1 хвилину симуляції в кВт·год
    // (Потужність у Ватах / 1000) -> кВт
    // (кВт * (1 / 60)) -> кВт·год за хвилину
    //
    const consumptionKWhPerMinute = (currentWattage / 1000) * (simulationSpeed / 60);

    if (consumptionKWhPerMinute > 0) {
        setDailyConsumption(prev => {
            const dayData = prev[dateKey] ? [...prev[dateKey]] : [];
            const existingIndex = dayData.findIndex(p => p.time === timeKey);
            
            if (existingIndex !== -1) {
                dayData[existingIndex] = { ...dayData[existingIndex], consumption: dayData[existingIndex].consumption + consumptionKWhPerMinute };
            } else {
                dayData.push({ time: timeKey, consumption: consumptionKWhPerMinute });
                dayData.sort((a,b) => a.time.localeCompare(b.time));
            }

            return { ...prev, [dateKey]: dayData };
        });
    }

  }, [simulationTime, appliances, simulationRunning, selectedDate, simulationSpeed]);
  
  const consumptionDataForSelectedDate = useMemo(() => {
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    return dailyConsumption[dateKey] || [];
  }, [selectedDate, dailyConsumption]);

  useEffect(() => {
    if (consumptionDataForSelectedDate.length > 0) {
      setStats(calculateStats(consumptionDataForSelectedDate.map(d => d.consumption)));
    } else {
      setStats(null);
    }
  }, [consumptionDataForSelectedDate]);

  const handleToggleAppliance = useCallback((id: string) => {
    setAppliances(prev =>
      prev.map(appliance =>
        appliance.id === id
          ? { ...appliance, status: appliance.status === 'on' ? 'off' : 'on' }
          : appliance
      )
    );
  }, []);
  
  const processAndSetData = (csvText: string) => {
    try {
        const { dailyData, firstDate } = parseCSV(csvText);
        setDailyConsumption(dailyData);
        if (firstDate) {
            setSelectedDate(startOfDay(firstDate));
            setSimulationTime(firstDate);
        }
        setSimulationRunning(false);
        toast({ title: "Успіх", description: "Дані про споживання успішно завантажено." });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Не вдалося розпізнати дані.";
        toast({ variant: "destructive", title: "Помилка", description: message });
    }
  }

  const handleFileUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      processAndSetData(text);
    };
    reader.readAsText(file);
  }, [toast]);

  const handleManualData = useCallback((text: string) => {
    processAndSetData(text);
  }, [toast]);

  const handleResetSimulation = useCallback(() => {
    setDailyConsumption({});
    const today = startOfDay(new Date());
    setSimulationTime(today);
    setSelectedDate(today);
    setSimulationRunning(false);
  }, []);

  const handleDateChange = useCallback((date: Date | undefined) => {
    if (date) {
      const newDate = startOfDay(date);
      setSelectedDate(newDate);
      if (!isSameDay(simulationTime, newDate)) {
        setSimulationTime(newDate);
      }
      setSimulationRunning(false);
    }
  }, [simulationTime]);

  const consumptionDataString = useMemo(() => {
    const hourlyData: {[hour: string]: number} = {};
    for (let i = 0; i < 24; i++) {
        const hourString = i.toString().padStart(2, '0');
        hourlyData[hourString] = 0;
    }
    consumptionDataForSelectedDate.forEach(point => {
        const hour = point.time.substring(0, 2);
        hourlyData[hour] += point.consumption;
    });

    const csvLines = Object.entries(hourlyData).map(([hour, consumption]) => `${hour}:00,${consumption.toFixed(4)}`);
    return `time,consumption_kWh\n` + csvLines.join('\n');
  }, [consumptionDataForSelectedDate]);
  
  const applianceList = useMemo(() => appliances.map(a => a.name), [appliances]);
  
  const availableDates = useMemo(() => {
      const dates = Object.keys(dailyConsumption).map(dateStr => new Date(dateStr));
      if (!dates.some(d => isSameDay(d, startOfDay(new Date())))) {
          dates.push(startOfDay(new Date()));
      }
      return dates;
  }, [dailyConsumption]);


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
          simulationTime={simulationTime}
        />
        
        <div className="grid gap-4 md:gap-8 sm:grid-cols-2">
          <StatsSummary stats={stats} />
          <ApplianceContribution energyData={consumptionDataString} appliances={applianceList} />
        </div>

        <ConsumptionChart 
            data={consumptionDataForSelectedDate} 
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
            availableDates={availableDates}
        />
        
        <EfficiencyRecommendations
          consumptionData={consumptionDataString}
          totalEnergyCost={stats?.total ?? 0}
        />
      </div>
    </div>
  );
}
