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
        setCost(totalEnergyCost * 0.15); // Assume a cost of $0.15 per kWh
    }
  }, [totalEnergyCost]);

  const handleAnalysis = async () => {
    if (consumptionData.split(/\r?\n/).length < 3) {
      toast({ variant: 'destructive', title: 'Not enough data', description: 'Please simulate or upload more energy data before analyzing.' });
      return;
    }
    if (cost <= 0) {
      toast({ variant: 'destructive', title: 'Invalid Cost', description: 'Please enter a total energy cost greater than zero.' });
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
      toast({ variant: 'destructive', title: 'Analysis Failed', description: 'Could not get efficiency recommendations.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Efficiency & Recommendations</CardTitle>
        <CardDescription>AI-powered insights to help you save energy and money.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
            <Label htmlFor="energy-cost">Total Energy Cost ($)</Label>
            <Input 
                id="energy-cost" 
                type="number" 
                placeholder="Enter total cost for analysis" 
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
                <span className="text-base font-medium text-primary">Energy Efficiency Score</span>
                <span className="text-sm font-medium text-primary">{result.energyEfficiencyPercentage.toFixed(0)}%</span>
              </div>
              <Progress value={result.energyEfficiencyPercentage} className="h-2" />
            </div>
            <div>
              <h4 className="font-semibold mb-2 flex items-center"><Lightbulb className="mr-2 h-4 w-4 text-accent" />Recommendations</h4>
              <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                {result.recommendations.split(/\s*-\s+|\s*\*\s+/).filter(Boolean).map((rec, i) => <li key={i}>{rec}</li>)}
              </ul>
            </div>
          </div>
        ) : (
            <div className="h-[150px] flex items-center justify-center text-center p-4 text-muted-foreground text-sm">
                Enter your total energy cost and click "Get Recommendations" for personalized tips.
            </div>
        )}
        <Button onClick={handleAnalysis} disabled={loading} className="w-full">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
          Get Recommendations
        </Button>
      </CardContent>
    </Card>
  );
}
