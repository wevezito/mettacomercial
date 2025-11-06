import { useState, useCallback, useEffect } from 'react';
import { AsaasMetrics } from '../asaas-config';

interface AsaasState {
  connected: boolean;
  loading: boolean;
  error: string | null;
  metrics: AsaasMetrics | null;
  financialSummary: any | null;
  lastSync: string | null;
}

interface DailySalesData {
  date: string;
  sales: number;
}

interface UseAsaasReturn extends AsaasState {
  testConnection: () => Promise<void>;
  fetchMetrics: (startDate: string, endDate: string) => Promise<void>;
  fetchAsaasMetrics: (startDate: string, endDate: string) => Promise<AsaasMetrics | null>;
  fetchFinancialSummary: (startDate: string, endDate: string) => Promise<void>;
  fetchDailySales: (year: number, month: number) => Promise<DailySalesData[]>;
  syncData: (startDate: string, endDate: string) => Promise<void>;
  clearError: () => void;
}

export function useAsaas(): UseAsaasReturn {
  const [state, setState] = useState<AsaasState>({
    connected: false,
    loading: false,
    error: null,
    metrics: null,
    financialSummary: null,
    lastSync: null
  });

  // Função genérica para fazer requisições à API
  const apiRequest = useCallback(async (
    endpoint: string,
    options: RequestInit = {}
  ): Promise<any> => {
    try {
      const response = await fetch(`/api/asaas${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        ...options
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (parseError) {
          // Se não conseguir parsear o JSON, usar a resposta como texto
          const text = await response.text();
          throw new Error(`Erro ${response.status}: ${response.statusText}. ${text}`);
        }
        
        const errorMessage = errorData.error || errorData.details || `Erro ${response.status}: ${response.statusText}`;
        throw new Error(errorMessage);
      }

      const data = await response.json();
      
      // Verificar se a resposta tem a estrutura esperada
      if (!data || (data.success === false && data.error)) {
        throw new Error(data.error || 'Erro desconhecido na resposta da API');
      }
      
      return data;
    } catch (error: any) {
      console.error('❌ Erro na requisição para API do Asaas:', error);
      console.error('Endpoint:', endpoint);
      console.error('Detalhes:', error.message);
      throw error;
    }
  }, []);

  // Testar conexão
  const testConnection = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      
      const data = await apiRequest('?action=test');
      
      setState(prev => ({
        ...prev,
        connected: data.connected,
        loading: false,
        error: data.connected ? null : 'Falha na conexão com Asaas'
      }));
    } catch (error: any) {
      setState(prev => ({
        ...prev,
        connected: false,
        loading: false,
        error: error.message || 'Erro ao testar conexão'
      }));
    }
  }, [apiRequest]);

  // Buscar métricas
  const fetchMetrics = useCallback(async (startDate: string, endDate: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      
      const data = await apiRequest(`?action=metrics&startDate=${startDate}&endDate=${endDate}`);
      
      setState(prev => ({
        ...prev,
        metrics: data.data,
        loading: false
      }));
    } catch (error: any) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Erro ao buscar métricas'
      }));
    }
  }, [apiRequest]);

  // Buscar métricas e retornar dados diretamente
  const fetchAsaasMetrics = useCallback(async (startDate: string, endDate: string): Promise<AsaasMetrics | null> => {
    try {
      const data = await apiRequest(`?action=metrics&startDate=${startDate}&endDate=${endDate}`);
      return data.data;
    } catch (error: any) {
      console.error('Erro ao buscar métricas do Asaas:', error);
      return null;
    }
  }, [apiRequest]);

  // Buscar vendas diárias do mês com dados reais do Asaas
  const fetchDailySales = useCallback(async (year: number, month: number): Promise<DailySalesData[]> => {
    try {
      // Validar que não estamos no futuro
      const today = new Date();
      const todayYear = today.getFullYear();
      const todayMonth = today.getMonth() + 1;
      
      if (year > todayYear || (year === todayYear && month > todayMonth)) {
        console.warn(`⚠️ Tentativa de buscar dados de mês futuro: ${year}-${month}. Usando mês atual: ${todayYear}-${todayMonth}`);
        year = todayYear;
        month = todayMonth;
      }
      
      // Garantir que o mês está no range válido (1-12)
      if (month < 1 || month > 12) {
        console.error(`❌ Mês inválido: ${month}. Usando mês atual.`);
        month = todayMonth;
        year = todayYear;
      }
      
      // Calcular datas corretamente
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0); // Último dia do mês anterior (que é o último dia do mês atual)
      
      // Garantir que não ultrapassamos hoje
      const todayDate = new Date();
      if (endDate > todayDate) {
        endDate.setTime(todayDate.getTime());
      }
      
      const startDateStr = startDate.toISOString().split('T')[0];
      const endDateStr = endDate.toISOString().split('T')[0];
      
      console.log(`🔍 Buscando dados reais do Asaas para ${year}-${month} (${startDateStr} até ${endDateStr})`);
      
      // Buscar dados detalhados do Asaas para o mês
      const data = await apiRequest(`?action=payments&startDate=${startDateStr}&endDate=${endDateStr}`);
      
      if (!data || !data.data || !Array.isArray(data.data) || data.data.length === 0) {
        console.log('📊 Nenhum pagamento encontrado no Asaas para este período');
        // Retornar array vazio em vez de dados de exemplo
        return [];
      }

      console.log(`📊 Encontrados ${data.data.length} pagamentos no Asaas`);

      // Processar os dados reais do Asaas - apenas valor total
      const dailyData = new Map<string, number>();
      
      data.data.forEach((payment: any) => {
        try {
          const date = payment.dueDate || payment.dateCreated || payment.createdDate || payment.date;
          if (!date) return;
          
          const dateObj = new Date(date);
          if (isNaN(dateObj.getTime())) return;
          
          const dateStr = dateObj.toISOString().split('T')[0];
          const amount = parseFloat(payment.value || payment.amount || 0);
          
          if (isNaN(amount)) return;
          
          if (!dailyData.has(dateStr)) {
            dailyData.set(dateStr, 0);
          }
          
          dailyData.set(dateStr, dailyData.get(dateStr)! + amount);
        } catch (err) {
          console.warn('⚠️ Erro ao processar pagamento:', err);
        }
      });

      // Converter para o formato esperado pelo gráfico
      const result: DailySalesData[] = [];
      const daysInMonth = new Date(year, month, 0).getDate();
      const todayDay = todayDate.getDate();
      const maxDay = year === todayYear && month === todayMonth ? todayDay : daysInMonth;
      
      for (let day = 1; day <= maxDay; day++) {
        const date = new Date(year, month - 1, day);
        const dateStr = date.toISOString().split('T')[0];
        const totalSales = dailyData.get(dateStr) || 0;
        
        result.push({
          date: dateStr,
          sales: totalSales
        });
      }
      
      console.log(`✅ Processados ${result.length} dias com dados do Asaas`);
      return result;
    } catch (error: any) {
      console.error('❌ Erro ao buscar vendas diárias:', error);
      console.error('Detalhes:', error.message);
      // Retornar array vazio em caso de erro
      return [];
    }
  }, [apiRequest]);


  // Buscar resumo financeiro
  const fetchFinancialSummary = useCallback(async (startDate: string, endDate: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      
      const data = await apiRequest(`?action=financial-summary&startDate=${startDate}&endDate=${endDate}`);
      
      setState(prev => ({
        ...prev,
        financialSummary: data.data,
        loading: false
      }));
    } catch (error: any) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Erro ao buscar resumo financeiro'
      }));
    }
  }, [apiRequest]);

  // Sincronizar dados
  const syncData = useCallback(async (startDate: string, endDate: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      
      const data = await apiRequest('?action=sync', {
        method: 'POST',
        body: JSON.stringify({ startDate, endDate })
      });
      
      setState(prev => ({
        ...prev,
        metrics: data.data.metrics,
        financialSummary: data.data.financialSummary,
        lastSync: data.data.syncedAt,
        loading: false
      }));
    } catch (error: any) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Erro ao sincronizar dados'
      }));
    }
  }, [apiRequest]);

  // Limpar erro
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  // Testar conexão automaticamente ao montar o hook
  useEffect(() => {
    testConnection();
  }, [testConnection]);

  return {
    ...state,
    testConnection,
    fetchMetrics,
    fetchAsaasMetrics,
    fetchFinancialSummary,
    fetchDailySales,
    syncData,
    clearError
  };
}

