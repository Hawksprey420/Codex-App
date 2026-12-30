'use server';
/**
 * @fileOverview A Genkit flow that summarizes inventory reports.
 *
 * - summarizeReport - A function that generates a concise summary of an inventory report.
 * - ReportSummariesInput - The input type for the summarizeReport function.
 * - ReportSummariesOutput - The return type for the summarizeReport function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ReportSummariesInputSchema = z.object({
  reportContent: z
    .string()
    .describe(
      'The full text content of the inventory report to be summarized.'
    ),
  reportType: z
    .string()
    .optional()
    .describe(
      'The type of report (e.g., "low stock", "borrowing history", "inventory summary"). This helps the AI contextualize the report.'
    ),
});
export type ReportSummariesInput = z.infer<typeof ReportSummariesInputSchema>;

const ReportSummariesOutputSchema = z.object({
  summary: z
    .string()
    .describe(
      'A concise natural language summary of the key findings, trends, and actionable insights from the report.'
    ),
});
export type ReportSummariesOutput = z.infer<typeof ReportSummariesOutputSchema>;

export async function summarizeReport(
  input: ReportSummariesInput
): Promise<ReportSummariesOutput> {
  if (process.env.CODEX_AUTH_MODE === 'workspace') throw new Error('Legacy advisor disabled');
  return aiReportSummariesFlow(input);
}

const aiReportSummariesPrompt = ai.definePrompt({
  name: 'aiReportSummariesPrompt',
  input: {schema: ReportSummariesInputSchema},
  output: {schema: ReportSummariesOutputSchema},
  prompt: `You are an AI inventory advisor for an organizational inventory system called Codex.
Your task is to analyze the provided inventory report and generate a concise natural language summary of its key findings and trends.
Highlight any important insights, anomalies, or actionable recommendations based on the data.

{{#if reportType}}
Report Type: {{{reportType}}}
{{/if}}
Report Content:
{{{reportContent}}}

Please provide a summary that is easy to understand for an administrator or inventory officer. Focus on identifying critical information that needs attention, such as items needing reorder, frequently borrowed items, or discrepancies.
`,
});

const aiReportSummariesFlow = ai.defineFlow(
  {
    name: 'aiReportSummariesFlow',
    inputSchema: ReportSummariesInputSchema,
    outputSchema: ReportSummariesOutputSchema,
  },
  async input => {
    const {output} = await aiReportSummariesPrompt(input);
    return output!;
  }
);
