
'use server';
/**
 * @fileOverview An AI Inventory Advisor that provides suggestions for optimal reorder points and identifies items for disposal.
 *
 * - aiReorderDisposalRecommendations - A function that handles the inventory analysis process.
 * - AiReorderDisposalRecommendationsInput - The input type for the aiReorderDisposalRecommendations function.
 * - AiReorderDisposalRecommendationsOutput - The return type for the aiReorderDisposalRecommendations function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AiReorderDisposalRecommendationsInputSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().describe('Unique identifier for the inventory item.'),
      name: z.string().describe('Name of the inventory item.'),
      quantity: z.number().describe('Current quantity of the item in stock.'),
      acquisitionDate: z
        .string()
        .datetime()
        .describe('Date when the item was acquired (ISO 8601 format).'),
      statusCondition: z
        .string()
        .describe('Current condition or status of the item (e.g., new, used, damaged).'),
      category: z.string().describe('Category of the item (e.g., electronics, office supplies).'),
      location: z.string().describe('Physical location where the item is stored.'),
      supplier: z.string().optional().describe('Optional: Supplier of the item.'),
      cost: z.number().optional().describe('Optional: Cost of the item.'),
      warrantyEndDate: z
        .string()
        .datetime()
        .optional()
        .describe('Optional: End date of the item\'s warranty (ISO 8601 format).'),
      photoDataUri: z
        .string()
        .optional()
        .describe(
          "Optional: A photo of the item, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
        ),
      last30DayUsage: z
        .number()
        .optional()
        .describe('Optional: Number of times or quantity used in the last 30 days. Required for optimal reorder point suggestions.'),
    })
  ).describe('A list of inventory items to analyze.'),
});
export type AiReorderDisposalRecommendationsInput = z.infer<
  typeof AiReorderDisposalRecommendationsInputSchema
>;

const AiReorderDisposalRecommendationsOutputSchema = z.object({
  reorderRecommendations: z
    .array(
      z.object({
        itemId: z.string().describe('The ID of the item recommended for reorder.'),
        itemName: z.string().describe('The name of the item recommended for reorder.'),
        suggestedReorderPoint: z.number().describe('The suggested stock level at which to reorder the item.'),
        reason: z.string().describe('The reason for the reorder recommendation.'),
      })
    )
    .describe('List of recommendations for reordering items.'),
  disposalRecommendations: z
    .array(
      z.object({
        itemId: z.string().describe('The ID of the item recommended for disposal.'),
        itemName: z.string().describe('The name of the item recommended for disposal.'),
        reasonForDisposal: z.string().describe('The reason why the item is suggested for disposal (e.g., obsolete, damaged, surplus).'),
        suggestedAction: z
          .string()
          .describe('The suggested action for disposal (e.g., dispose, recycle, sell, donate).'),
      })
    )
    .describe('List of recommendations for disposing of items.'),
});
export type AiReorderDisposalRecommendationsOutput = z.infer<
  typeof AiReorderDisposalRecommendationsOutputSchema
>;

const aiReorderDisposalRecommendationsPrompt = ai.definePrompt({
  name: 'aiReorderDisposalRecommendationsPrompt',
  input: { schema: AiReorderDisposalRecommendationsInputSchema },
  output: { schema: AiReorderDisposalRecommendationsOutputSchema },
  prompt: `You are an AI Inventory Advisor for Codex, an organizational inventory system. Your goal is to analyze the provided inventory items and suggest optimal reorder points for items that might be running low or need proactive management, and identify items that are surplus, obsolete, or in poor condition for disposal.

Analyze each item based on its quantity, acquisition date, condition, category, location, and recent usage. Pay close attention to items with low stock or high usage for reorder suggestions, and items that are old, damaged, or have very low usage for disposal suggestions.

For reorder recommendations, consider items that are essential, frequently used, or have quantities below a reasonable threshold based on their usage. Suggest a numerical reorder point and a brief reason.

For disposal recommendations, identify items that are old, damaged, have very low or no recent usage, or are significantly surplus for their category. Suggest a clear reason for disposal and a specific action (e.g., "dispose", "recycle", "sell", "donate", "archive").

Here is the inventory data:

Items:
{{#each items}}
  - ID: {{{id}}}
    Name: {{{name}}}
    Quantity: {{{quantity}}}
    Acquisition Date: {{{acquisitionDate}}}
    Condition: {{{statusCondition}}}
    Category: {{{category}}}
    Location: {{{location}}}
    {{#if supplier}}Supplier: {{{supplier}}}{{/if}}
    {{#if cost}}Cost: {{{cost}}}{{/if}}
    {{#if warrantyEndDate}}Warranty End Date: {{{warrantyEndDate}}}{{/if}}
    {{#if last30DayUsage}}Last 30 Day Usage: {{{last30DayUsage}}}{{/if}}
    {{#if photoDataUri}}Photo: {{media url=photoDataUri}}{{/if}}
{{/each}}

Please provide your recommendations in a structured JSON format as specified by the output schema.`,
});

const aiReorderDisposalRecommendationsFlow = ai.defineFlow(
  {
    name: 'aiReorderDisposalRecommendationsFlow',
    inputSchema: AiReorderDisposalRecommendationsInputSchema,
    outputSchema: AiReorderDisposalRecommendationsOutputSchema,
  },
  async (input) => {
    const { output } = await aiReorderDisposalRecommendationsPrompt(input);
    return output!;
  }
);

export async function aiReorderDisposalRecommendations(
  input: AiReorderDisposalRecommendationsInput
): Promise<AiReorderDisposalRecommendationsOutput> {
  if (process.env.CODEX_AUTH_MODE === 'workspace') throw new Error('Legacy advisor disabled');
  return aiReorderDisposalRecommendationsFlow(input);
}
