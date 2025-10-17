'use server';

/**
 * @fileOverview Процес, який оцінює енергоефективність та надає рекомендації.
 *
 * - energyEfficiencyRecommendations - Функція, що оцінює енергоефективність та надає рекомендації.
 * - EnergyEfficiencyRecommendationsInput - Вхідний тип для функції energyEfficiencyRecommendations.
 * - EnergyEfficiencyRecommendationsOutput - Тип, що повертається функцією energyEfficiencyRecommendations.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EnergyEfficiencyRecommendationsInputSchema = z.object({
  consumptionData: z
    .string()
    .describe(
      'Дані про споживання енергії, бажано у вигляді рядка CSV або JSON, що включає назву приладу та споживання потужності з часом.'
    ),
  totalEnergyCost: z
    .number()
    .describe('Загальна вартість енергії за аналізований період.'),
  averageDailyTemperature: z
    .number()
    .optional()
    .describe(
      'Середньодобова температура за період, якщо є, що може впливати на витрати на опалення/охолодження.'
    ),
});
export type EnergyEfficiencyRecommendationsInput = z.infer<
  typeof EnergyEfficiencyRecommendationsInputSchema
>;

const EnergyEfficiencyRecommendationsOutputSchema = z.object({
  energyEfficiencyPercentage: z
    .number()
    .describe(
      'Загальна енергоефективність у відсотках на основі наданих даних.'
    ),
  recommendations: z
    .string()
    .describe(
      'Конкретні, дієві рекомендації щодо підвищення енергоефективності, такі як використання приладів у непікові години або перехід на більш ефективні моделі.'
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
  prompt: `Ви — експерт-консультант з енергоефективності. Проаналізуйте надані дані про споживання енергії та надайте оцінку енергоефективності (у відсотках) та конкретні рекомендації щодо покращення.

Дані про споживання енергії: {{{consumptionData}}}
Загальна вартість енергії: {{{totalEnergyCost}}}
Середньодобова температура: {{{averageDailyTemperature}}}

Враховуйте такі фактори, як закономірності використання приладів, загальну вартість енергії та, якщо є, вплив середньодобової температури на потреби в опаленні чи охолодженні. Надайте дієві рекомендації, щоб допомогти користувачеві заощадити енергію та зменшити витрати.

Відформатуйте свою відповідь, щоб включити як відсоток енергоефективності, так і маркований список рекомендацій, переконавшись, що рекомендації є якомога конкретнішими, враховуючи надані дані.`,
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
