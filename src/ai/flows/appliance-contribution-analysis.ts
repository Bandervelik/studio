'use server';

/**
 * @fileOverview Аналізує дані про споживання енергії для визначення відсоткового внеску кожного приладу в загальні витрати на енергію.
 *
 * - applianceContributionAnalysis - Функція, яка аналізує дані про споживання енергії та повертає відсотковий внесок кожного приладу.
 * - ApplianceContributionAnalysisInput - Вхідний тип для функції applianceContributionAnalysis.
 * - ApplianceContributionAnalysisOutput - Тип, що повертається функцією applianceContributionAnalysis.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ApplianceContributionAnalysisInputSchema = z.object({
  energyData: z.string().describe('Дані про споживання енергії у форматі CSV або JSON.'),
  appliances: z.array(z.string()).describe('Список приладів для аналізу.'),
});

export type ApplianceContributionAnalysisInput = z.infer<typeof ApplianceContributionAnalysisInputSchema>;

const ApplianceContributionAnalysisOutputSchema = z.array(
  z.object({
    appliance: z.string().describe('Назва приладу.'),
    percentage: z.number().describe('Відсотковий внесок у загальні витрати на енергію.'),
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
  prompt: `Ви — експерт з аналізу енергоспоживання.

Ви проаналізуєте дані про споживання енергії, щоб визначити відсотковий внесок кожного приладу в загальні витрати на енергію.

Дані про енергію: {{{energyData}}}
Прилади: {{#each appliances}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}

Поверніть відсотковий внесок кожного приладу в загальні витрати на енергію у форматі JSON.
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
