"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Goals } from "@/lib/hooks/use-goals";
import { Trophy, Sparkles } from "lucide-react";

interface ProgressCardsProps {
  goals: Goals;
  currentRevenue: number;
  period: 'daily' | 'weekly' | 'monthly';
}

export function ProgressCards({ goals, currentRevenue, period }: ProgressCardsProps) {
  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
  };

  const getGoalData = () => {
    switch (period) {
      case 'daily':
        return {
          current: currentRevenue,
          goal: goals.daily,
          label: 'Meta Diária',
          progress: (currentRevenue / goals.daily) * 100
        };
      case 'weekly':
        return {
          current: currentRevenue,
          goal: goals.weekly,
          label: 'Meta Semanal',
          progress: (currentRevenue / goals.weekly) * 100
        };
      case 'monthly':
        return {
          current: currentRevenue,
          goal: goals.commercial,
          label: 'Meta Comercial',
          progress: (currentRevenue / goals.commercial) * 100
        };
    }
  };

  const goalData = getGoalData();
  const isExceeded = goalData.progress >= 100;

  return (
    <Card className={`bg-gray-900 border-gray-700 transition-all duration-300 ${
      isExceeded 
        ? 'border-yellow-500 shadow-lg shadow-yellow-500/20 ring-2 ring-yellow-500/50' 
        : ''
    }`}>
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-white font-semibold">{goalData.label}</h4>
            {isExceeded && (
              <div className="flex items-center gap-1 text-yellow-500 animate-pulse">
                <Trophy className="h-4 w-4" />
                <Sparkles className="h-3 w-3" />
              </div>
            )}
          </div>
          <p className={`text-sm ${isExceeded ? 'text-yellow-400 font-semibold' : 'text-gray-300'}`}>
            {formatCurrency(goalData.current)} de {formatCurrency(goalData.goal)}
            {isExceeded && (
              <span className="ml-2 text-yellow-500">
                (+{formatCurrency(goalData.current - goalData.goal)})
              </span>
            )}
          </p>
          
          {/* Barra de Progresso */}
          <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                isExceeded 
                  ? 'bg-gradient-to-r from-yellow-500 to-yellow-400 animate-pulse' 
                  : 'bg-primary'
              }`}
              style={{ width: `${Math.min(goalData.progress, 100)}%` }}
            />
          </div>
          
          <div className="flex justify-end">
            <span className={`font-semibold ${
              isExceeded ? 'text-yellow-500' : 'text-primary'
            }`}>
              {goalData.progress.toFixed(1)}%
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
