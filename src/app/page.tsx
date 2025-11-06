"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DollarSign,
  TrendingUp,
  Target,
  Settings,
  BarChart3,
  Users,
  Trophy,
  Sparkles
} from "lucide-react";
import { useMetaAds } from "@/lib/hooks/use-meta-ads";
import { useGoals, Goals } from "@/lib/hooks/use-goals";
import { GoalsModal } from "@/components/ui/goals-modal";
import { ProgressCards } from "@/components/ui/progress-cards";
import { DailySalesChart } from "@/components/ui/daily-sales-chart";
import { Recebimento, Squad } from "@/lib/types/database";

export default function Dashboard() {
  // Estados locais
  const [selectedPeriod, setSelectedPeriod] = useState<string>("mes");
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [dailyRevenue, setDailyRevenue] = useState<number>(0);
  const [weeklyRevenue, setWeeklyRevenue] = useState<number>(0);
  const [monthlyRevenue, setMonthlyRevenue] = useState<number>(0);
  const [dailySalesData, setDailySalesData] = useState<Array<{date: string, sales: number}>>([]);
  const [dailySalesLoading, setDailySalesLoading] = useState<boolean>(false);
  const [recebimentos, setRecebimentos] = useState<Recebimento[]>([]);
  const [recebimentosMesAtual, setRecebimentosMesAtual] = useState<Recebimento[]>([]); // Para squads
  const [squads, setSquads] = useState<Squad[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Refs para evitar loops infinitos
  const lastFetchedPeriod = useRef<string>('');
  const isFetchingMetaAds = useRef<boolean>(false);

  const {
    connected: metaAdsConnected,
    loading: metaAdsLoading,
    totalSpend: metaAdsSpend,
    totalLeads: metaAdsLeads,
    fetchAccountMetrics: fetchMetaAdsMetrics
  } = useMetaAds();

  const { goals, setGoals } = useGoals();

  // Função para calcular datas baseado no período selecionado
  const getDateRange = (period: string) => {
    const today = new Date();
    let start: Date;
    let end: Date;

    switch (period) {
      case "hoje":
        start = new Date(today);
        end = new Date(today);
        break;
      case "semana":
        start = new Date(today);
        start.setDate(today.getDate() - today.getDay()); // Domingo
        end = new Date(today);
        end.setDate(today.getDate() - today.getDay() + 6); // Sábado
        break;
      case "mes":
        start = new Date(today.getFullYear(), today.getMonth(), 1);
        end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        break;
      case "trimestre":
        const currentMonth = today.getMonth();
        const startMonth = Math.floor(currentMonth / 3) * 3;
        start = new Date(today.getFullYear(), startMonth, 1);
        end = new Date(today.getFullYear(), startMonth + 3, 0);
        break;
      case "ano":
        start = new Date(today.getFullYear(), 0, 1);
        end = new Date(today.getFullYear(), 11, 31);
        break;
      default:
        start = new Date(today.getFullYear(), today.getMonth(), 1);
        end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        break;
    }

    return {
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0]
    };
  };

  // Buscar recebimentos
  const fetchRecebimentos = async (startDate?: string, endDate?: string) => {
    try {
      let url = '/api/recebimentos';
      if (startDate && endDate) {
        url += `?startDate=${startDate}&endDate=${endDate}`;
      }
      
      const response = await fetch(url);
      const result = await response.json();
      
      if (result.success) {
        setRecebimentos(result.data);
        return result.data;
      }
      return [];
    } catch (error) {
      console.error('Erro ao buscar recebimentos:', error);
      return [];
    }
  };

  // Buscar squads
  const fetchSquads = async () => {
    try {
      const response = await fetch('/api/squads');
      const result = await response.json();
      if (result.success) {
        setSquads(result.data);
      }
    } catch (error) {
      console.error('Erro ao buscar squads:', error);
    }
  };

  // Buscar dados quando o período mudar (apenas para métricas principais, não para squads)
  useEffect(() => {
    const { startDate, endDate } = getDateRange(selectedPeriod);
    console.log('📅 Dashboard - Período mudou:', { selectedPeriod, startDate, endDate });
    
    // Buscar recebimentos do período selecionado para métricas principais
    fetchRecebimentos(startDate, endDate);
    
    // Buscar métricas do Meta Ads apenas se estiver conectado e período realmente mudou
    if (metaAdsConnected && !metaAdsLoading && !isFetchingMetaAds.current && lastFetchedPeriod.current !== selectedPeriod) {
      console.log('✅ Dashboard - Buscando métricas Meta Ads para período:', { selectedPeriod, startDate, endDate });
      lastFetchedPeriod.current = selectedPeriod;
      isFetchingMetaAds.current = true;
      
      fetchMetaAdsMetrics(startDate, endDate).finally(() => {
        isFetchingMetaAds.current = false;
      });
    }
  }, [selectedPeriod]);

  // Buscar squads na inicialização
  useEffect(() => {
    fetchSquads();
  }, []);

  // Buscar recebimentos do mês atual para os squads (independente do período selecionado)
  useEffect(() => {
    const fetchRecebimentosMesAtual = async () => {
      try {
        const today = new Date();
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today);
        
        const startMonthStr = startOfMonth.toISOString().split('T')[0];
        const endMonthStr = endOfMonth.toISOString().split('T')[0];
        
        let url = '/api/recebimentos';
        if (startMonthStr && endMonthStr) {
          url += `?startDate=${startMonthStr}&endDate=${endMonthStr}`;
        }
        
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success) {
          setRecebimentosMesAtual(result.data);
        }
      } catch (error) {
        console.error('Erro ao buscar recebimentos do mês atual:', error);
      }
    };

    fetchRecebimentosMesAtual();
  }, []);

  // Buscar métricas do Meta Ads quando a conexão for estabelecida pela primeira vez
  useEffect(() => {
    // Só buscar se estiver conectado, não estiver carregando, e ainda não tiver buscado para este período
    if (metaAdsConnected && !metaAdsLoading && !isFetchingMetaAds.current && lastFetchedPeriod.current === '') {
      const { startDate, endDate } = getDateRange(selectedPeriod);
      console.log('✅ Dashboard - Conectado pela primeira vez! Buscando métricas Meta Ads:', { startDate, endDate, selectedPeriod });
      
      lastFetchedPeriod.current = selectedPeriod;
      isFetchingMetaAds.current = true;
      
      const timer = setTimeout(() => {
        fetchMetaAdsMetrics(startDate, endDate).finally(() => {
          isFetchingMetaAds.current = false;
        });
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [metaAdsConnected, metaAdsLoading, selectedPeriod]);
  
  // Log dos valores calculados para debug (apenas quando valores mudarem significativamente)
  useEffect(() => {
    if (!metaAdsLoading) {
      console.log('📊 Dashboard - Valores Meta Ads atualizados:', {
        metaAdsSpend,
        metaAdsLeads,
        periodo: selectedPeriod
      });
    }
  }, [metaAdsSpend, metaAdsLeads, selectedPeriod]);

  // Buscar dados diários, semanais e mensais separadamente
  useEffect(() => {
    const fetchPeriodData = async () => {
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      
      // Buscar dados do dia atual
      const dailyData = await fetchRecebimentos(todayStr, todayStr);
      const dailyTotal = dailyData.reduce((sum: number, r: Recebimento) => sum + r.amount, 0);
      setDailyRevenue(dailyTotal);

      // Buscar dados da semana atual (domingo até hoje)
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay()); // Domingo
      const endOfWeek = new Date(today); // Hoje
      
      const startWeekStr = startOfWeek.toISOString().split('T')[0];
      const endWeekStr = endOfWeek.toISOString().split('T')[0];
      
      const weeklyData = await fetchRecebimentos(startWeekStr, endWeekStr);
      const weeklyTotal = weeklyData.reduce((sum: number, r: Recebimento) => sum + r.amount, 0);
      setWeeklyRevenue(weeklyTotal);

      // Buscar dados do mês atual (1º dia do mês até hoje)
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const endOfMonth = new Date(today); // Hoje
      
      const startMonthStr = startOfMonth.toISOString().split('T')[0];
      const endMonthStr = endOfMonth.toISOString().split('T')[0];
      
      const monthlyData = await fetchRecebimentos(startMonthStr, endMonthStr);
      const monthlyTotal = monthlyData.reduce((sum: number, r: Recebimento) => sum + r.amount, 0);
      setMonthlyRevenue(monthlyTotal);
      
      setLoading(false);
    };

    fetchPeriodData();
  }, []);

  // Buscar dados diários do mês atual para o gráfico
  useEffect(() => {
    const fetchCurrentMonthDailySales = async () => {
      setDailySalesLoading(true);
      try {
        const today = new Date();
        const currentYear = today.getFullYear();
        const currentMonth = today.getMonth() + 1;
        
        const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
        const endOfMonth = new Date(currentYear, currentMonth, 0);
        const todayDate = new Date();
        
        const startMonthStr = startOfMonth.toISOString().split('T')[0];
        const endMonthStr = todayDate > endOfMonth 
          ? endOfMonth.toISOString().split('T')[0]
          : todayDate.toISOString().split('T')[0];
        
        const data = await fetchRecebimentos(startMonthStr, endMonthStr);
        
        // Processar dados por dia
        const dailyDataMap = new Map<string, number>();
        
        data.forEach((recebimento: Recebimento) => {
          const date = recebimento.receipt_date.split('T')[0];
          if (!dailyDataMap.has(date)) {
            dailyDataMap.set(date, 0);
          }
          dailyDataMap.set(date, dailyDataMap.get(date)! + recebimento.amount);
        });

        // Criar array com todos os dias do mês
        const result: Array<{date: string, sales: number}> = [];
        const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
        const todayDay = todayDate.getDate();
        const maxDay = currentMonth === todayDate.getMonth() + 1 && currentYear === todayDate.getFullYear() 
          ? todayDay 
          : daysInMonth;
        
        for (let day = 1; day <= maxDay; day++) {
          const date = new Date(currentYear, currentMonth - 1, day);
          const dateStr = date.toISOString().split('T')[0];
          const totalSales = dailyDataMap.get(dateStr) || 0;
          
          result.push({
            date: dateStr,
            sales: totalSales
          });
        }
        
        setDailySalesData(result);
      } catch (error) {
        console.error('Erro ao buscar vendas diárias:', error);
        setDailySalesData([]);
      } finally {
        setDailySalesLoading(false);
      }
    };

    fetchCurrentMonthDailySales();
  }, []);

  // Calcular métricas baseadas no período selecionado
  const getMetrics = () => {
    if (loading) {
      return {
        totalSales: 0,
        totalPayments: 0,
        averageTicket: 0
      };
    }

    const periodRecebimentos = recebimentos;
    const totalSales = periodRecebimentos.reduce((sum, r) => sum + r.amount, 0);
    const totalPayments = periodRecebimentos.length;
    const averageTicket = totalPayments > 0 ? totalSales / totalPayments : 0;

    return {
      totalSales,
      totalPayments,
      averageTicket
    };
  };

  const metrics = getMetrics();

  // Calcular ROAS (Return on Ad Spend)
  const calculateROAS = () => {
    if (!metaAdsSpend || metaAdsSpend === 0) return 0;
    return metrics.totalSales / metaAdsSpend;
  };

  const roas = calculateROAS();

  // Calcular CAC (Custo por Aquisição de Cliente)
  const calculateCAC = () => {
    if (!metaAdsSpend || metaAdsSpend === 0 || metrics.totalSales === 0) return 0;
    return metaAdsSpend / metrics.totalSales;
  };

  const cac = calculateCAC();

  // Calcular receita por squad (sempre do mês atual, independente do período selecionado)
  const getSquadRevenue = (squadId: number) => {
    // Usar recebimentos do mês atual (recebimentosMesAtual)
    return recebimentosMesAtual
      .filter(r => r.squad_id === squadId)
      .reduce((sum, r) => sum + r.amount, 0);
  };

  // Função para formatar moeda
  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
  };

  // Função para salvar metas
  const handleSaveGoals = (newGoals: Goals) => {
    setGoals(newGoals);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
            Visão geral das métricas e performance do negócio
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Seletor de Período */}
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hoje">Hoje</SelectItem>
              <SelectItem value="semana">Esta Semana</SelectItem>
              <SelectItem value="mes">Mês Atual</SelectItem>
              <SelectItem value="trimestre">Trimestre</SelectItem>
              <SelectItem value="ano">Ano Atual</SelectItem>
            </SelectContent>
          </Select>

          {/* Botão Editar Metas */}
          <Button
            variant="outline"
            onClick={() => setIsGoalsModalOpen(true)}
            className="flex items-center justify-center gap-2 w-full sm:w-auto"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Editar Metas</span>
            <span className="sm:hidden">Metas</span>
          </Button>
        </div>
      </div>

      {/* Métricas Principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total em Vendas</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold text-white break-words">
              {loading ? '...' : metrics.totalSales.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
              })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Total bruto do período
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Recebimentos</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold text-white">
              {loading ? '...' : metrics.totalPayments}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Cobranças confirmadas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold text-white break-words">
              {loading ? '...' : metrics.averageTicket.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
              })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Valor médio por pagamento
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ROAS</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold text-white">
              {metaAdsLoading || !metaAdsSpend || metaAdsSpend === 0 ? '...' : `${roas.toFixed(2)}x`}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Retorno sobre investimento
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Barras de Progresso das Metas */}
      <div className="space-y-4">
        <h3 className="text-base sm:text-lg font-semibold text-foreground">Progresso das Metas</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <ProgressCards 
            goals={goals} 
            currentRevenue={dailyRevenue} 
            period="daily" 
          />
          <ProgressCards 
            goals={goals} 
            currentRevenue={weeklyRevenue} 
            period="weekly" 
          />
          <ProgressCards 
            goals={goals} 
            currentRevenue={monthlyRevenue} 
            period="monthly" 
          />
        </div>
      </div>

      {/* Progresso Squads */}
      {squads.length > 0 && (() => {
        // Calcular progresso de todos os squads para encontrar o líder
        const squadsWithProgress = squads.map(squad => {
          const squadRevenue = getSquadRevenue(squad.id);
          const progress = squad.commercial_goal > 0 
            ? (squadRevenue / squad.commercial_goal) * 100 
            : 0;
          return { squad, revenue: squadRevenue, progress };
        });

        // Encontrar o squad com maior progresso (ou maior receita se progresso igual)
        const leader = squadsWithProgress.reduce((prev, current) => {
          if (current.progress > prev.progress) return current;
          if (current.progress === prev.progress && current.revenue > prev.revenue) return current;
          return prev;
        }, squadsWithProgress[0]);

        return (
          <div className="space-y-4">
            <h3 className="text-base sm:text-lg font-semibold text-foreground">Progresso Squads</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {squadsWithProgress.map(({ squad, revenue, progress }) => {
                const isLeader = leader.squad.id === squad.id;
                const isExceeded = progress >= 100;

                return (
                  <Card 
                    key={squad.id} 
                    className={`bg-gray-900 border-gray-700 transition-all duration-300 ${
                      isLeader 
                        ? 'border-yellow-500 shadow-lg shadow-yellow-500/20 ring-2 ring-yellow-500/50 transform scale-105' 
                        : ''
                    } ${
                      isExceeded && !isLeader
                        ? 'border-yellow-500/50 shadow-lg shadow-yellow-500/10 ring-1 ring-yellow-500/30'
                        : ''
                    }`}
                  >
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-white font-semibold">{squad.name}</h4>
                          {isLeader && (
                            <div className="flex items-center gap-1 text-yellow-500 animate-pulse">
                              <Trophy className="h-5 w-5" />
                              <Sparkles className="h-4 w-4" />
                            </div>
                          )}
                          {isExceeded && !isLeader && (
                            <Trophy className="h-4 w-4 text-yellow-500" />
                          )}
                        </div>
                        <p className={`text-sm ${
                          isExceeded || isLeader ? 'text-yellow-400 font-semibold' : 'text-gray-300'
                        }`}>
                          {revenue.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0
                          })} de {squad.commercial_goal.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0
                          })}
                          {isExceeded && (
                            <span className="ml-2 text-yellow-500">
                              (+{formatCurrency(revenue - squad.commercial_goal)})
                            </span>
                          )}
                        </p>
                        
                        {/* Barra de Progresso */}
                        <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                          <div 
                            className={`h-2 rounded-full transition-all duration-300 ${
                              isExceeded 
                                ? 'bg-gradient-to-r from-yellow-500 to-yellow-400 animate-pulse' 
                                : isLeader
                                ? 'bg-gradient-to-r from-yellow-600 to-yellow-500'
                                : 'bg-primary'
                            }`}
                            style={{ width: `${Math.min(progress, 100)}%` }}
                          />
                        </div>
                        
                        <div className="flex justify-end">
                          <span className={`font-semibold ${
                            isExceeded || isLeader ? 'text-yellow-500' : 'text-primary'
                          }`}>
                            {progress.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Gráfico de Recebimentos Diários */}
      <div className="space-y-4">
        <h3 className="text-base sm:text-lg font-semibold text-foreground">Recebimentos Diários do Mês</h3>
        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <DailySalesChart 
            data={dailySalesData} 
            loading={dailySalesLoading} 
          />
        </div>
      </div>

      {/* Formas de Pagamento */}
      <div className="space-y-4">
        <h3 className="text-base sm:text-lg font-semibold text-foreground">Formas de Pagamento</h3>
        {(() => {
          // Calcular dados do mês atual
          const today = new Date();
          const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
          const endOfMonth = new Date(today);
          
          const monthRecebimentos = recebimentosMesAtual.filter(r => {
            const receiptDate = new Date(r.receipt_date);
            return receiptDate >= startOfMonth && receiptDate <= endOfMonth;
          });
          
          // Formas de pagamento
          const pixTotal = monthRecebimentos
            .filter(r => r.payment_method === 'Pix')
            .reduce((sum, r) => sum + r.amount, 0);
          
          const cartaoTotal = monthRecebimentos
            .filter(r => r.payment_method === 'Cartão de crédito')
            .reduce((sum, r) => sum + r.amount, 0);
          
          const totalFormas = pixTotal + cartaoTotal;
          const pixPercent = totalFormas > 0 ? (pixTotal / totalFormas) * 100 : 0;
          const cartaoPercent = totalFormas > 0 ? (cartaoTotal / totalFormas) * 100 : 0;
          
          // Tipos de pagamento
          const novoClienteTotal = monthRecebimentos
            .filter(r => r.payment_type === 'Novo cliente')
            .reduce((sum, r) => sum + r.amount, 0);
          
          const renovacaoTotal = monthRecebimentos
            .filter(r => r.payment_type === 'Renovação')
            .reduce((sum, r) => sum + r.amount, 0);
          
          const servicoTotal = monthRecebimentos
            .filter(r => r.payment_type === 'Serviço')
            .reduce((sum, r) => sum + r.amount, 0);
          
          const totalTipos = novoClienteTotal + renovacaoTotal + servicoTotal;
          const novoClientePercent = totalTipos > 0 ? (novoClienteTotal / totalTipos) * 100 : 0;
          const renovacaoPercent = totalTipos > 0 ? (renovacaoTotal / totalTipos) * 100 : 0;
          const servicoPercent = totalTipos > 0 ? (servicoTotal / totalTipos) * 100 : 0;
          
          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Formas de Pagamento */}
              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Formas de Pagamento</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">Pix</span>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-semibold">{formatCurrency(pixTotal)}</span>
                        <span className="text-primary font-semibold">{pixPercent.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-green-500 h-2 rounded-full transition-all"
                        style={{ width: `${pixPercent}%` }}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">Cartão de Crédito</span>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-semibold">{formatCurrency(cartaoTotal)}</span>
                        <span className="text-primary font-semibold">{cartaoPercent.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-blue-500 h-2 rounded-full transition-all"
                        style={{ width: `${cartaoPercent}%` }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Tipos de Pagamento */}
              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Tipos de Pagamento</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">Novo Cliente</span>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-semibold">{formatCurrency(novoClienteTotal)}</span>
                        <span className="text-primary font-semibold">{novoClientePercent.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-purple-500 h-2 rounded-full transition-all"
                        style={{ width: `${novoClientePercent}%` }}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">Renovação</span>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-semibold">{formatCurrency(renovacaoTotal)}</span>
                        <span className="text-primary font-semibold">{renovacaoPercent.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-orange-500 h-2 rounded-full transition-all"
                        style={{ width: `${renovacaoPercent}%` }}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">Serviço</span>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-semibold">{formatCurrency(servicoTotal)}</span>
                        <span className="text-primary font-semibold">{servicoPercent.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-cyan-500 h-2 rounded-full transition-all"
                        style={{ width: `${servicoPercent}%` }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        })()}
      </div>

      {/* Performance de Anúncios */}
      <div className="space-y-4">
        <h3 className="text-base sm:text-lg font-semibold text-foreground">Performance de Anúncios</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Investido</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-xl sm:text-2xl font-bold text-white break-words">
                  {metaAdsLoading ? '...' : (metaAdsSpend || 0).toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Investimento em anúncios
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">CAC</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-xl sm:text-2xl font-bold text-white break-words">
                  {metaAdsLoading || !metaAdsSpend || metaAdsSpend === 0 || metrics.totalSales === 0 
                    ? '...' 
                    : cac.toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })
                  }
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Custo por aquisição de cliente
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Leads</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-xl sm:text-2xl font-bold text-white">
                  {metaAdsLoading ? '...' : metaAdsLeads || 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Formulários e WhatsApp
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

      {/* Modal de Editar Metas */}
      <GoalsModal
        isOpen={isGoalsModalOpen}
        onClose={() => setIsGoalsModalOpen(false)}
        goals={goals}
        onSave={handleSaveGoals}
      />
    </div>
  );
}
