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
  Lightbulb, 
  Sparkles, 
  RefreshCw,
  RotateCcw,
  Trash2,
  ArrowRight
} from 'lucide-react';
import { aiReorderDisposalRecommendations, AiReorderDisposalRecommendationsOutput } from '@/ai/flows/ai-reorder-disposal-recommendations';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import { InventoryItem } from '@/lib/types';
import { useToast } from "@/hooks/use-toast";

export default function AdvisorPage() {
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<AiReorderDisposalRecommendationsOutput | null>(null);
  const { toast } = useToast();
  
  const { user } = useUser();
  const firestore = useFirestore();

  const itemsRef = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'items');
  }, [firestore, user]);

  const { data: items } = useCollection<InventoryItem>(itemsRef);

  const generateRecommendations = async () => {
    if (!items || items.length === 0) return;
    
    setLoading(true);
    try {
      // Map Firestore items to fit the AI flow input with strict ISO date formatting
      const itemsForAi = items.map(item => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        acquisitionDate: item.acquisitionDate ? new Date(item.acquisitionDate).toISOString() : new Date().toISOString(),
        statusCondition: item.statusCondition,
        category: item.category,
        location: item.location,
        last30DayUsage: item.last30DayUsage || 0,
        supplier: item.supplier || "Not specified",
        cost: item.cost || 0,
        warrantyEndDate: item.warrantyEndDate ? new Date(item.warrantyEndDate).toISOString() : undefined
      }));

      const result = await aiReorderDisposalRecommendations({ items: itemsForAi });
      setRecommendations(result);
      
      toast({
        title: "Analysis complete",
        description: "The AI Advisor has generated fresh inventory insights.",
      });
    } catch (error: any) {
      console.error("AI Advisor error:", error);
      toast({
        variant: "destructive",
        title: "Analysis failed",
        description: "The AI could not process your inventory. Check your GEMINI_API_KEY environment variable.",
      });
    } finally {
      setLoading(false);
    }
  };

  const hasNoItems = !items || items.length === 0;

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">AI Inventory Advisor</h1>
          <p className="text-muted-foreground">Smart insights powered by GenAI to optimize your organization's physical assets.</p>
        </div>
        <Button 
          onClick={generateRecommendations} 
          disabled={loading || hasNoItems}
          className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? "Analyzing Inventory..." : "Run AI Analysis"}
        </Button>
      </div>

      {hasNoItems && (
        <Card className="border-dashed bg-accent/20 border-2">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
             <div className="h-16 w-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-6">
              <Lightbulb className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No Items Found</h3>
            <p className="text-muted-foreground max-w-md mb-8">
              The AI Advisor needs inventory data to provide recommendations. 
              Please add some items in the Inventory page first.
            </p>
            <Button asChild variant="outline">
              <a href="/inventory">Go to Inventory</a>
            </Button>
          </CardContent>
        </Card>
      )}

      {!recommendations && !loading && !hasNoItems && (
        <Card className="border-dashed bg-accent/20 border-2">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="h-16 w-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-6">
              <Lightbulb className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Ready to Optimize?</h3>
            <p className="text-muted-foreground max-w-md mb-8">
              Click the button above to let the AI analyze your item usage patterns, 
              acquisition history, and current stock levels from your database.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-2xl">
              <div className="flex flex-col items-center gap-2">
                <div className="h-10 w-10 rounded-lg bg-white flex items-center justify-center text-primary font-bold">1</div>
                <p className="text-sm font-medium">Identify low stock trends</p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="h-10 w-10 rounded-lg bg-white flex items-center justify-center text-primary font-bold">2</div>
                <p className="text-sm font-medium">Spot surplus/dead stock</p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="h-10 w-10 rounded-lg bg-white flex items-center justify-center text-primary font-bold">3</div>
                <p className="text-sm font-medium">Optimal reorder points</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {loading && (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-12 flex flex-col items-center justify-center">
              <div className="w-full max-w-md space-y-4">
                <div className="flex justify-between items-end">
                  <span className="text-sm font-medium">AI analysis in progress...</span>
                  <span className="text-xs text-muted-foreground">This may take a few seconds</span>
                </div>
                <Progress value={45} className="h-2" />
                <div className="grid grid-cols-2 gap-2 mt-8 animate-pulse">
                  <div className="h-24 bg-muted rounded-lg"></div>
                  <div className="h-24 bg-muted rounded-lg"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {recommendations && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-t-4 border-t-primary shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary font-semibold mb-1">
                <RotateCcw className="h-4 w-4" />
                <span>Reorder Suggestions</span>
              </div>
              <CardTitle>Restock Recommendations</CardTitle>
              <CardDescription>Items identified for replenishment based on current stock and usage.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recommendations.reorderRecommendations.length > 0 ? (
                recommendations.reorderRecommendations.map((rec) => (
                  <div key={rec.itemId} className="p-4 rounded-xl bg-accent/30 border border-accent">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold">{rec.itemName}</h4>
                      <Badge className="bg-primary text-primary-foreground">Point: {rec.suggestedReorderPoint}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{rec.reason}</p>
                    <Button variant="link" size="sm" asChild className="px-0 mt-2 text-primary">
                      <a href="/transactions">
                        Record Stock Adjustment <ArrowRight className="h-3 w-3 ml-1" />
                      </a>
                    </Button>
                  </div>
                ))
              ) : (
                <p className="text-center py-8 text-muted-foreground italic">No reorder recommendations at this time.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-t-4 border-t-orange-600 shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-2 text-orange-600 font-semibold mb-1">
                <Trash2 className="h-4 w-4" />
                <span>Disposal Suggestions</span>
              </div>
              <CardTitle>Asset Lifecycle Management</CardTitle>
              <CardDescription>Old, damaged, or surplus items recommended for removal or archiving.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recommendations.disposalRecommendations.length > 0 ? (
                recommendations.disposalRecommendations.map((rec) => (
                  <div key={rec.itemId} className="p-4 rounded-xl bg-orange-50 border border-orange-100 dark:bg-orange-950/10 dark:border-orange-900/20">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-orange-900 dark:text-orange-200">{rec.itemName}</h4>
                      <Badge variant="outline" className="border-orange-200 text-orange-700 dark:border-orange-900/50 dark:text-orange-400">
                        {rec.suggestedAction}
                      </Badge>
                    </div>
                    <p className="text-sm text-orange-800/80 dark:text-orange-300/80">{rec.reasonForDisposal}</p>
                    <Button variant="link" size="sm" asChild className="px-0 mt-2 text-orange-700 dark:text-orange-400">
                      <a href="/transactions">
                        Process Action <ArrowRight className="h-3 w-3 ml-1" />
                      </a>
                    </Button>
                  </div>
                ))
              ) : (
                <p className="text-center py-8 text-muted-foreground italic">No disposal recommendations at this time.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
