"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { Appliance, DailyConsumption, Stats, ConsumptionDataPoint } from '@/lib/types';
import { initialAppliances } from '@/lib/data';
import { calculateStats, parseCSV, getMinuteConsumption, getConsumptionDataAsCSV } from '@/lib/utils';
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
  const [simulationSpeed, setSimulationSpeed] = useState(60); // Start at 60 minutes per second
  const simulationTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Main simulation logic
  useEffect(() => {
    if (!simulationRunning) {
      if (simulationTimerRef.current) {
        clearInterval(simulationTimerRef.current);
      }
      return;
    }

    const runSimulationStep = () => {
      setSimulationTime(prevTime => {
        const nextTime = addMinutes(prevTime, 1);
        
        // Record consumption for the PREVIOUS minute (prevTime)
        const dateKey = format(prevTime, 'yyyy-MM-dd');
        const timeKey = format(prevTime, 'HH:mm');
        
        const activeAppliances = appliances.filter(a => a.status === 'on');
        const currentWattage = activeAppliances.reduce((acc, a) => acc + a.wattage, 0);
        
        // Consumption for 1 minute in kWh: (Wattage / 1000) * (1 hour / 60 minutes)
        const consumptionKWh = (currentWattage / 1000) / 60; 

        if (consumptionKWh > 0) {
          setDailyConsumption(prev => {
            const dayData = prev[dateKey] || {};
            const newConsumption = (dayData[timeKey] || 0) + consumptionKWh;
            const updatedDayData = { ...dayData, [timeKey]: newConsumption };
            return { ...prev, [dateKey]: updatedDayData };
          });
        }
        
        // Automatically switch the calendar view to the current simulation day
        if (!isSameDay(selectedDate, nextTime)) {
            setSelectedDate(startOfDay(nextTime));
        }

        return nextTime;
      });
    };

    const interval = 1000 / simulationSpeed;
    simulationTimerRef.current = setInterval(runSimulationStep, interval);

    return () => {
      if (simulationTimerRef.current) {
        clearInterval(simulationTimerRef.current);
      }
    };
  }, [simulationRunning, simulationSpeed, appliances, selectedDate]);
  
  const minuteConsumptionForSelectedDate: ConsumptionDataPoint[] = useMemo(() => {
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    const consumptionForDay = dailyConsumption[dateKey] || {};
    return getMinuteConsumption(consumptionForDay);
  }, [selectedDate, dailyConsumption]);

  useEffect(() => {
    if (minuteConsumptionForSelectedDate.length > 0) {
        // Calculate stats based on minute-by-minute consumption, not cumulative
        const consumptionValues = minuteConsumptionForSelectedDate.map(d => d.consumption);
        setStats(calculateStats(consumptionValues));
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
      // Don't sync simulation time here to allow viewing past data while simulation might be running elsewhere
      // setSimulationTime(newDate); 
      setSimulationRunning(false);
    }
  }, []);

  const handleSetSimulationSpeed = useCallback((speed: number) => {
    setSimulationSpeed(speed);
  }, []);
  
  const consumptionDataStringForAI = useMemo(() => {
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    return getConsumptionDataAsCSV(dailyConsumption[dateKey] || {});
  }, [selectedDate, dailyConsumption]);
  
  const applianceList = useMemo(() => appliances.map(a => a.name), [appliances]);
  
  const availableDates = useMemo(() => {
      const dates = Object.keys(dailyConsumption).map(dateStr => startOfDay(new Date(dateStr)));
      // Add today if not already present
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
