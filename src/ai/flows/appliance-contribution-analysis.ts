'use server';

/**
 * @fileOverview Analyzes energy consumption data to determine the percentage contribution of each appliance to the overall energy costs.
 *
 * - applianceContributionAnalysis - A function that analyzes energy consumption data and returns the percentage contribution of each appliance.
 * - ApplianceContributionAnalysisInput - The input type for the applianceContributionAnalysis function.
 * - ApplianceContributionAnalysisOutput - The return type for the applianceContributionAnalysis function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ApplianceContributionAnalysisInputSchema = z.object({
  energyData: z.string().describe('Energy consumption data in CSV or JSON format.'),
  appliances: z.array(z.string()).describe('List of appliances to analyze.'),
});

export type ApplianceContributionAnalysisInput = z.infer<typeof ApplianceContributionAnalysisInputSchema>;

const ApplianceContributionAnalysisOutputSchema = z.array(
  z.object({
    appliance: z.string().describe('Name of the appliance.'),
    percentage: z.number().describe('Percentage contribution to overall energy costs.'),
  })
);

export type ApplianceContributionAnalysisOutput = z.infer<typeof ApplianceContributionAnalysisOutputSchema>;

export async function applianceContributionAnalysis(input: ApplianceContributionAnalysisInput): Promise<ApplianceContributionAnalysisOutput> {
  return applianceContributionAnalysisFlow(input);
}

const applianceContributionAnalysisPrompt = ai.definePrompt({
  name: 'applianceContributionAnalysisPrompt',
  input: {
    schema: ApplianceContributionAnalysisInputSchema,
  },
  output: {
    schema: ApplianceContributionAnalysisOutputSchema,
  },
  prompt: `You are an expert energy analyst.

You will analyze energy consumption data to determine the percentage contribution of each appliance to the overall energy costs.

Energy Data: {{{energyData}}}
Appliances: {{#each appliances}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}

Return the percentage contribution of each appliance to the overall energy costs in JSON format.
`,
});

const applianceContributionAnalysisFlow = ai.defineFlow(
  {
    name: 'applianceContributionAnalysisFlow',
    inputSchema: ApplianceContributionAnalysisInputSchema,
    outputSchema: ApplianceContributionAnalysisOutputSchema,
  },
  async input => {
    const {output} = await applianceContributionAnalysisPrompt(input);
    return output!;
  }
);
