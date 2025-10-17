"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { energyEfficiencyRecommendations, type EnergyEfficiencyRecommendationsOutput } from '@/ai/flows/energy-efficiency-recommendations';
import { Loader2, Sparkles, Lightbulb } from 'lucide-react';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

interface EfficiencyRecommendationsProps {
  consumptionData: string;
  totalEnergyCost: number;
}

export function EfficiencyRecommendations({ consumptionData, totalEnergyCost }: EfficiencyRecommendationsProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EnergyEfficiencyRecommendationsOutput | null>(null);
  const [cost, setCost] = useState(0);
  const { toast } = useToast();
  
  useEffect(() => {
    if (totalEnergyCost > 0) {
        setCost(totalEnergyCost * 0.15); // Припустимо вартість $0.15 за кВт·год
    }
  }, [totalEnergyCost]);

  const handleAnalysis = async () => {
    if (consumptionData.split(/\r?\n/).length < 3) {
      toast({ variant: 'destructive', title: 'Недостатньо даних', description: 'Будь ласка, симулюйте або завантажте більше даних про енергію перед аналізом.' });
      return;
    }
    if (cost <= 0) {
      toast({ variant: 'destructive', title: 'Неправильна вартість', description: 'Будь ласка, введіть загальну вартість енергії більшу за нуль.' });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const output = await energyEfficiencyRecommendations({ 
        consumptionData, 
        totalEnergyCost: cost
      });
      setResult(output);
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Аналіз не вдався', description: 'Не вдалося отримати рекомендації щодо ефективності.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ефективність та Рекомендації</CardTitle>
        <CardDescription>Поради від ШІ, які допоможуть вам заощадити енергію та гроші.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
            <Label htmlFor="energy-cost">Загальна вартість енергії ($)</Label>
            <Input 
                id="energy-cost" 
                type="number" 
                placeholder="Введіть загальну вартість для аналізу" 
                value={cost > 0 ? cost.toFixed(2) : ''}
                onChange={(e) => setCost(parseFloat(e.target.value) || 0)}
            />
        </div>
        {loading ? (
           <div className="h-[150px] flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin" />
           </div>
        ) : result ? (
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-base font-medium text-primary">Оцінка енергоефективності</span>
                <span className="text-sm font-medium text-primary">{result.energyEfficiencyPercentage.toFixed(0)}%</span>
              </div>
              <Progress value={result.energyEfficiencyPercentage} className="h-2" />
            </div>
            <div>
              <h4 className="font-semibold mb-2 flex items-center"><Lightbulb className="mr-2 h-4 w-4 text-accent" />Рекомендації</h4>
              <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                {result.recommendations.split(/\s*-\s+|\s*\*\s+/).filter(Boolean).map((rec, i) => <li key={i}>{rec}</li>)}
              </ul>
            </div>
          </div>
        ) : (
            <div className="h-[150px] flex items-center justify-center text-center p-4 text-muted-foreground text-sm">
                Введіть загальну вартість енергії та натисніть "Отримати рекомендації" для персональних порад.
            </div>
        )}
        <Button onClick={handleAnalysis} disabled={loading} className="w-full">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
          Отримати рекомендації
        </Button>
      </CardContent>
    </Card>
  );
}
