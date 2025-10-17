'use server';

/**
 * @fileOverview A flow that evaluates energy efficiency and provides recommendations.
 *
 * - energyEfficiencyRecommendations - A function that evaluates energy efficiency and provides recommendations.
 * - EnergyEfficiencyRecommendationsInput - The input type for the energyEfficiencyRecommendations function.
 * - EnergyEfficiencyRecommendationsOutput - The return type for the energyEfficiencyRecommendations function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EnergyEfficiencyRecommendationsInputSchema = z.object({
  consumptionData: z
    .string()
    .describe(
      'Energy consumption data, preferably as a CSV or JSON string, including appliance name and wattage usage over time.'
    ),
  totalEnergyCost: z
    .number()
    .describe('The total energy cost for the period being analyzed.'),
  averageDailyTemperature: z
    .number()
    .optional()
    .describe(
      'The average daily temperature for the period, if available, which can affect heating/cooling costs.'
    ),
});
export type EnergyEfficiencyRecommendationsInput = z.infer<
  typeof EnergyEfficiencyRecommendationsInputSchema
>;

const EnergyEfficiencyRecommendationsOutputSchema = z.object({
  energyEfficiencyPercentage: z
    .number()
    .describe(
      'The overall energy efficiency as a percentage, based on the provided data.'
    ),
  recommendations: z
    .string()
    .describe(
      'Specific, actionable recommendations for improving energy efficiency, such as using appliances during off-peak hours or upgrading to more efficient models.'
    ),
});
export type EnergyEfficiencyRecommendationsOutput = z.infer<
  typeof EnergyEfficiencyRecommendationsOutputSchema
>;

export async function energyEfficiencyRecommendations(
  input: EnergyEfficiencyRecommendationsInput
): Promise<EnergyEfficiencyRecommendationsOutput> {
  return energyEfficiencyRecommendationsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'energyEfficiencyRecommendationsPrompt',
  input: {schema: EnergyEfficiencyRecommendationsInputSchema},
  output: {schema: EnergyEfficiencyRecommendationsOutputSchema},
  prompt: `You are an expert energy efficiency consultant. Analyze the provided energy consumption data and provide an energy efficiency score (as a percentage) and specific recommendations for improvement.

Energy Consumption Data: {{{consumptionData}}}
Total Energy Cost: {{{totalEnergyCost}}}
Average Daily Temperature: {{{averageDailyTemperature}}}

Consider factors like appliance usage patterns, total energy cost, and, if available, the impact of average daily temperature on heating or cooling needs. Provide actionable recommendations to help the user save energy and reduce costs.

Format your response to include both the energy efficiency percentage and a bulleted list of recommendations, ensuring recommendations are as specific as possible given the data provided.`,
});

const energyEfficiencyRecommendationsFlow = ai.defineFlow(
  {
    name: 'energyEfficiencyRecommendationsFlow',
    inputSchema: EnergyEfficiencyRecommendationsInputSchema,
    outputSchema: EnergyEfficiencyRecommendationsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
