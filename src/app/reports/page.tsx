"use client";

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  FileText, 
  Download, 
  Share2, 
  PieChart, 
  AlertCircle,
  Clock,
  Briefcase,
  History,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { summarizeReport } from '@/ai/flows/ai-report-summaries-flow';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const REPORT_TYPES = [
  { id: 'summary', title: 'Inventory Summary', desc: 'Complete list of assets with valuations.', icon: Briefcase },
  { id: 'low-stock', title: 'Low Stock Report', desc: 'Items currently below safety threshold.', icon: AlertCircle },
  { id: 'borrowed', title: 'Borrowed Items', desc: 'List of items currently out with students.', icon: Clock },
  { id: 'history', title: 'Borrowing History', desc: 'Full log of all check-outs and returns.', icon: History },
  { id: 'audit', title: 'Full Audit Trail', desc: 'Complete history of all inventory changes.', icon: FileText },
];

export default function ReportsPage() {
  const [summarizing, setSummarizing] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);

  const handleSummarize = async () => {
    setSummarizing(true);
    try {
      const content = `Report generated on ${new Date().toLocaleDateString()}. 
        Total Items: 42. Categories: Electronics, Furniture, Audio. 
        Critical Alerts: 5 items below stock limit (Epson Projector, Office Chair). 
        Assets Out: 2 items currently borrowed.
        Value: Total estimated asset value $15,400.`;
      
      const result = await summarizeReport({ 
        reportContent: content,
        reportType: 'Inventory Health Summary'
      });
      setAiSummary(result.summary);
    } catch (e) {
      console.error(e);
    } finally {
      setSummarizing(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Reporting Tool</h1>
          <p className="text-muted-foreground">Generate, export, and analyze inventory data reports.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {REPORT_TYPES.map((type) => (
          <Card key={type.id} className="hover:shadow-lg transition-all group border-none shadow-sm">
            <CardHeader className="pb-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                <type.icon className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="text-lg">{type.title}</CardTitle>
              <CardDescription>{type.desc}</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Button size="sm" className="w-full gap-2">
                <Download className="h-3 w-3" /> PDF
              </Button>
              <Button size="sm" variant="outline" className="w-full gap-2">
                <Download className="h-3 w-3" /> CSV
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" /> AI Report Analysis
          </h2>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleSummarize} 
            disabled={summarizing}
            className="gap-2"
          >
            {summarizing ? <RefreshCw className="h-4 w-4 animate-spin" /> : <PieChart className="h-4 w-4" />}
            {summarizing ? "Summarizing..." : "Generate AI Insight"}
          </Button>
        </div>

        {aiSummary ? (
          <Alert className="bg-primary/5 border-primary/20">
            <Sparkles className="h-4 w-4 text-primary" />
            <AlertTitle className="text-primary font-bold">Executive Summary</AlertTitle>
            <AlertDescription className="text-muted-foreground leading-relaxed">
              {aiSummary}
            </AlertDescription>
          </Alert>
        ) : (
          <Card className="border-dashed">
            <CardContent className="py-12 flex flex-col items-center justify-center text-center opacity-50">
              <PieChart className="h-12 w-12 mb-4 text-muted-foreground" />
              <p>Click "Generate AI Insight" to get a natural language summary of your current system state.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}