
"use client";

import React, { useState, useMemo } from 'react';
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
  PieChart, 
  AlertCircle,
  Clock,
  Briefcase,
  History,
  Sparkles,
  RefreshCw,
  Table as TableIcon,
  TrendingUp,
  ArrowRight,
  Printer
} from 'lucide-react';
import { summarizeReport } from '@/ai/flows/ai-report-summaries-flow';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import { InventoryItem, Transaction } from '@/lib/types';
import { exportToCSV } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from "@/hooks/use-toast";

const REPORT_TYPES = [
  { id: 'inventory', title: 'Inventory Summary', desc: 'Complete list of assets with valuations.', icon: Briefcase },
  { id: 'low-stock', title: 'Low Stock Report', desc: 'Items currently below safety threshold.', icon: AlertCircle },
  { id: 'transactions', title: 'Activity History', desc: 'Full log of all movements and adjustments.', icon: History },
];

export default function ReportsPage() {
  const [summarizing, setSummarizing] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const { toast } = useToast();

  const { user } = useUser();
  const firestore = useFirestore();

  const itemsRef = useMemoFirebase(() => user ? collection(firestore, 'items') : null, [firestore, user]);
  const transactionsRef = useMemoFirebase(() => user ? collection(firestore, 'transactions') : null, [firestore, user]);

  const { data: items, isLoading: itemsLoading } = useCollection<InventoryItem>(itemsRef);
  const { data: transactions, isLoading: txLoading } = useCollection<Transaction>(transactionsRef);

  const stats = useMemo(() => {
    if (!items) return { total: 0, lowStock: 0, value: 0 };
    return {
      total: items.length,
      lowStock: items.filter(i => i.quantity < 10).length,
      value: items.reduce((acc, curr) => acc + (curr.cost || 0) * curr.quantity, 0)
    };
  }, [items]);

  const handleSummarize = async () => {
    if (!items || !transactions) return;
    setSummarizing(true);
    try {
      const lowStockNames = items.filter(i => i.quantity < 10).map(i => `${i.name} (${i.quantity})`).join(', ');
      const recentTx = transactions.slice(0, 5).map(t => `${t.userName} ${t.transactionType} ${t.itemName}`).join('; ');
      
      const content = `
        System Snapshot as of ${new Date().toLocaleString()}:
        Total Assets: ${stats.total} across multiple categories.
        Estimated Inventory Value: ₱${stats.value.toLocaleString()}.
        Low Stock Items: ${lowStockNames || 'None'}.
        Recent Activity: ${recentTx || 'No recent transactions'}.
      `;
      
      const result = await summarizeReport({ 
        reportContent: content,
        reportType: 'General System Health & Activity'
      });
      setAiSummary(result.summary);
    } catch (e) {
      console.error(e);
    } finally {
      setSummarizing(false);
    }
  };

  const handleExport = (type: string) => {
    if (type === 'inventory' && items) {
      exportToCSV(items, 'codex_inventory_report');
    } else if (type === 'transactions' && transactions) {
      exportToCSV(transactions, 'codex_activity_log');
    } else if (type === 'low-stock' && items) {
      const lowStock = items.filter(i => i.quantity < 10);
      exportToCSV(lowStock, 'codex_low_stock_report');
    }
  };

  const handleDownloadChecklist = async () => {
    if (typeof window === 'undefined') return;
    
    const element = document.getElementById('printable-checklist');
    if (!element) return;

    try {
      // @ts-ignore - html2pdf doesn't always have strict types
      const html2pdf = (await import('html2pdf.js')).default;
      
      const opt = {
        margin: [10, 10],
        filename: `codex_audit_checklist_${new Date().toISOString().split('T')[0]}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
          scale: 2, 
          useCORS: true,
          logging: false,
          letterRendering: true
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      // Show the element temporarily for the capture
      element.classList.remove('hidden');
      
      await html2pdf().set(opt).from(element).save();
      
      // Re-hide it
      element.classList.add('hidden');
      
      toast({
        title: "Download Started",
        description: "Your audit checklist PDF is being generated.",
      });
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast({
        variant: "destructive",
        title: "Download Failed",
        description: "Could not generate the PDF file.",
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Reporting & Analytics</h1>
          <p className="text-muted-foreground">Monitor system health and export audit-ready data.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="border-none shadow-sm bg-primary/5">
          <CardHeader className="pb-2">
            <CardDescription className="text-primary font-bold uppercase text-[10px]">Asset Count</CardDescription>
            <CardTitle className="text-3xl font-bold">{itemsLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : stats.total}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Total unique items in database</p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-orange-50 dark:bg-orange-950/20">
          <CardHeader className="pb-2">
            <CardDescription className="text-orange-600 font-bold uppercase text-[10px]">Critical Alerts</CardDescription>
            <CardTitle className="text-3xl font-bold text-orange-600">{itemsLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : stats.lowStock}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Items needing immediate attention</p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="font-bold uppercase text-[10px]">Inventory Valuation</CardDescription>
            <CardTitle className="text-3xl font-bold">₱{stats.value.toLocaleString()}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Total estimated replacement cost</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {REPORT_TYPES.map((type) => (
          <Card key={type.id} className="hover:shadow-md transition-all border-none shadow-sm">
            <CardHeader className="pb-3">
              <div className="h-10 w-10 rounded-lg bg-accent flex items-center justify-center mb-2">
                <type.icon className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="text-lg">{type.title}</CardTitle>
              <CardDescription className="text-xs">{type.desc}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full gap-2 border-primary/20 hover:bg-primary/5"
                onClick={() => handleExport(type.id)}
                disabled={itemsLoading || txLoading}
              >
                <Download className="h-3 w-3" /> Export to CSV
              </Button>
              {type.id === 'inventory' && (
                <Button 
                  variant="secondary" 
                  size="sm" 
                  className="w-full gap-2"
                  onClick={handleDownloadChecklist}
                  disabled={itemsLoading || !items || items.length === 0}
                >
                  <Download className="h-3 w-3" /> Download Audit PDF
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" /> AI Executive Insight
          </h2>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleSummarize} 
            disabled={summarizing || itemsLoading}
            className="gap-2"
          >
            {summarizing ? <RefreshCw className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
            {summarizing ? "Analyzing..." : "Generate Insights"}
          </Button>
        </div>

        {aiSummary ? (
          <Alert className="bg-primary/5 border-primary/20 p-6">
            <Sparkles className="h-5 w-5 text-primary" />
            <AlertTitle className="text-primary font-bold mb-2">System Performance Summary</AlertTitle>
            <AlertDescription className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {aiSummary}
            </AlertDescription>
          </Alert>
        ) : (
          <Card className="border-dashed bg-accent/10 border-2">
            <CardContent className="py-12 flex flex-col items-center justify-center text-center">
              <div className="h-12 w-12 rounded-full bg-white flex items-center justify-center shadow-sm mb-4">
                <PieChart className="h-6 w-6 text-primary opacity-40" />
              </div>
              <h3 className="font-semibold mb-1">No AI Analysis Generated</h3>
              <p className="text-sm text-muted-foreground max-w-sm mb-6">
                Click the button above to have the AI Advisor scan your live inventory and transaction history for trends.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <TableIcon className="h-5 w-5 text-primary" />
            Recent Activity Snapshot
          </CardTitle>
          <CardDescription>The last 5 events recorded in the organization.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {txLoading ? (
              <div className="flex justify-center py-4"><RefreshCw className="h-6 w-6 animate-spin text-primary" /></div>
            ) : transactions && transactions.length > 0 ? (
              transactions.slice(0, 5).map((tx) => (
                <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg border bg-accent/5">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{tx.transactionType}</Badge>
                    <div>
                      <p className="text-sm font-medium">{tx.userName} adjusted {tx.itemName}</p>
                      <p className="text-[10px] text-muted-foreground">{new Date(tx.transactionDate).toLocaleString()}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" asChild>
                    <a href="/transactions" className="h-8 w-8 p-0"><ArrowRight className="h-4 w-4" /></a>
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-center py-8 text-muted-foreground italic text-sm">No recent transactions found.</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Hidden Printable Checklist Section - Strict University USG Format */}
      <div id="printable-checklist" className="hidden print:block print:relative print:p-0 print:bg-white">
        <div className="text-left mb-4">
          <p className="text-sm font-serif">I. Supplies Count Sheet</p>
        </div>
        
        <div className="text-center mb-6 space-y-1">
          <h2 className="text-sm font-bold bg-yellow-300 inline-block px-4 font-serif">
            University Student Government - Tiniguiban Heights
          </h2>
          <h1 className="text-sm font-bold uppercase block font-serif">SUPPLIES COUNT SHEET</h1>
          <h3 className="text-xs font-bold bg-yellow-300 inline-block px-4 font-serif">
            2nd Sem A.Y. 2025-2026
          </h3>
        </div>

        <table className="w-full border-collapse border border-black font-serif">
          <thead>
            <tr>
              <th className="border border-black px-2 py-1 text-center text-xs font-bold w-[10%]">Qty</th>
              <th className="border border-black px-2 py-1 text-center text-xs font-bold w-[40%]">Particulars</th>
              <th className="border border-black px-2 py-1 text-center text-xs font-bold w-[15%]">Date of Acquisition</th>
              <th className="border border-black px-2 py-1 text-center text-xs font-bold w-[15%]">Remarks</th>
              <th className="border border-black px-2 py-1 text-center text-xs font-bold w-[20%]">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items?.map((item) => (
              <tr key={item.id}>
                <td className="border border-black px-2 py-1 text-center text-xs">{item.quantity}</td>
                <td className="border border-black px-2 py-1 text-left text-xs">{item.name}</td>
                <td className="border border-black px-2 py-1 text-center text-xs">
                  {item.acquisitionDate ? new Date(item.acquisitionDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : ''}
                </td>
                <td className="border border-black px-2 py-1 text-left text-xs">
                  {item.statusCondition === 'New' || item.statusCondition === 'Good' ? 'E' : `E - ${item.statusCondition}`}
                </td>
                <td className="border border-black px-2 py-1 text-left text-xs">
                  ₱{(item.quantity * (item.cost || 0)).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <style jsx global>{`
          @media print {
            body { 
              background: white !important; 
              color: black !important;
              font-family: serif !important;
            }
            #printable-checklist {
              display: block !important;
              position: static !important;
              width: 100% !important;
              padding: 0 !important;
            }
            .no-print, header, nav, footer, sidebar, .sidebar-inset, .dashboard-layout-main-header {
              display: none !important;
            }
            table {
              border-collapse: collapse !important;
              width: 100% !important;
            }
            th, td {
              border: 1px solid black !important;
              padding: 4px !important;
            }
            .bg-yellow-300 {
              background-color: #fde047 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
        `}</style>
      </div>
    </DashboardLayout>
  );
}
