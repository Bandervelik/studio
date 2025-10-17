"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { Appliance, DailyConsumption, Stats, ConsumptionDataPoint } from '@/lib/types';
import { initialAppliances } from '@/lib/data';
import { calculateStats, parseCSV, getMinuteConsumption, getConsumptionDataAsCSV } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { format, startOfDay, addMinutes, isSameDay, addDays } from 'date-fns';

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
  const [simulationSpeed, setSimulationSpeed] = useState(60); // Start at 1 hour per second
  const simulationTimerRef = useRef<NodeJS.Timeout | null>(null);

  const runSimulationStep = useCallback(() => {
    setSimulationTime(prev => {
        const nextMinute = addMinutes(prev, 1);
        if (isSameDay(prev, nextMinute)) {
            return nextMinute;
        }
        // It's a new day
        const nextDay = startOfDay(nextMinute);
        setSelectedDate(nextDay);
        return nextDay;
    });
  }, []);
  
  const handleSetSimulationSpeed = useCallback((speed: number) => {
    setSimulationSpeed(speed);
  }, []);

  useEffect(() => {
    if (simulationRunning) {
      const interval = 1000 / simulationSpeed;
      simulationTimerRef.current = setInterval(runSimulationStep, interval);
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
  }, [simulationRunning, runSimulationStep, simulationSpeed]);

  // Effect to record consumption data
  useEffect(() => {
    const dateKey = format(simulationTime, 'yyyy-MM-dd');
    const timeKey = format(simulationTime, 'HH:mm');
    
    // Automatically switch the calendar view to the current simulation day
    if (!isSameDay(selectedDate, simulationTime)) {
        setSelectedDate(startOfDay(simulationTime));
    }
    
    if (!simulationRunning) return;

    const activeAppliances = appliances.filter(a => a.status === 'on');
    const currentWattage = activeAppliances.reduce((acc, a) => acc + a.wattage, 0);
    
    // Consumption for 1 simulation minute in kWh
    const consumptionKWh = (currentWattage / 1000) / 60; 

    if (consumptionKWh > 0) {
       setDailyConsumption(prev => {
        const dayData = prev[dateKey] ? { ...prev[dateKey] } : {};
        const newConsumption = (dayData[timeKey] || 0) + consumptionKWh;
        const updatedDayData = { ...dayData, [timeKey]: newConsumption };
        
        return { ...prev, [dateKey]: updatedDayData };
      });
    }
  }, [simulationTime, appliances, simulationRunning, selectedDate]);
  
  const minuteConsumptionForSelectedDate: ConsumptionDataPoint[] = useMemo(() => {
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    const consumptionForDay = dailyConsumption[dateKey] || {};
    return getMinuteConsumption(consumptionForDay);
  }, [selectedDate, dailyConsumption]);

  useEffect(() => {
    if (minuteConsumptionForSelectedDate.length > 0) {
      const cumulativeData = minuteConsumptionForSelectedDate.reduce((acc, d, i) => {
        const total = i > 0 ? acc[i-1].consumption + d.consumption : d.consumption;
        acc.push({ ...d, consumption: total });
        return acc;
      }, [] as ConsumptionDataPoint[]);

      setStats(calculateStats(cumulativeData.map(d => d.consumption)));
    } else {
      setStats(null);
    }
  }, [minuteConsumptionForSelectedDate]);

  const handleToggleAppliance = useCallback((id: string) => {
    setAppliances(prev =>
      prev.map(appliance =>
        appliance.id === id
          ? { ...appliance, status: appliance.status === 'on' ? 'off' : 'on' }
          : appliance
      )
    );
  }, []);
  
  const processAndSetData = useCallback((csvText: string) => {
    try {
        const { dailyData, firstDate } = parseCSV(csvText);
        setDailyConsumption(dailyData);
        if (firstDate) {
            const startDate = startOfDay(firstDate);
            setSelectedDate(startDate);
            setSimulationTime(startDate);
        }
        setSimulationRunning(false);
        toast({ title: "Успіх", description: "Дані про споживання успішно завантажено." });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Не вдалося розпізнати дані.";
        toast({ variant: "destructive", title: "Помилка", description: message });
    }
  }, [toast]);

  const handleFileUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      processAndSetData(text);
    };
    reader.readAsText(file);
  }, [processAndSetData]);

  const handleManualData = useCallback((text: string) => {
    processAndSetData(text);
  }, [processAndSetData]);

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
      setSimulationTime(newDate); // Sync simulation time with selected date
      setSimulationRunning(false);
    }
  }, []);
  
  const consumptionDataStringForAI = useMemo(() => {
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    return getConsumptionDataAsCSV(dailyConsumption[dateKey] || {});
  }, [selectedDate, dailyConsumption]);
  
  const applianceList = useMemo(() => appliances.map(a => a.name), [appliances]);
  
  const availableDates = useMemo(() => {
      const dates = Object.keys(dailyConsumption).map(dateStr => startOfDay(new Date(dateStr)));
      const today = startOfDay(new Date());
      if (!dates.some(d => isSameDay(d, today))) {
          dates.push(today);
      }
      return dates.sort((a,b) => a.getTime() - b.getTime());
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
          onSetSimulationSpeed={handleSetSimulationSpeed}
          onResetSimulation={handleResetSimulation}
          simulationTime={simulationTime}
        />
        
        <div className="grid gap-4 md:gap-8 sm:grid-cols-2">
          <StatsSummary stats={stats} />
          <ApplianceContribution energyData={consumptionDataStringForAI} appliances={applianceList} />
        </div>

        <ConsumptionChart 
            data={minuteConsumptionForSelectedDate} 
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
            availableDates={availableDates}
        />
        
        <EfficiencyRecommendations
          consumptionData={consumptionDataStringForAI}
          totalEnergyCost={stats?.total ?? 0}
        />
      </div>
    </div>
  );
}
