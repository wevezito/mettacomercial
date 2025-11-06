import axios from 'axios';
import { META_ADS_CONFIG, MetaAdsMetrics, MetaAdsCampaign } from '../meta-ads-config';

class MetaAdsService {
  private baseURL: string;
  private accessToken: string;
  private get adAccountId() {
    // Buscar do banco de dados sempre que acessado
    try {
      // Importação dinâmica para evitar problemas de SSR
      if (typeof window === 'undefined') {
        // Server-side: usar import dinâmico
        const db = require('../db').default;
        const setting = db.prepare('SELECT value FROM settings WHERE key = ?').get('meta_ads_account_id') as { value: string } | undefined;
        return setting?.value || META_ADS_CONFIG.AD_ACCOUNT_ID;
      }
      // Client-side: retornar valor padrão
      return META_ADS_CONFIG.AD_ACCOUNT_ID;
    } catch (error) {
      return META_ADS_CONFIG.AD_ACCOUNT_ID;
    }
  }

  constructor() {
    this.baseURL = META_ADS_CONFIG.BASE_URL;
    this.accessToken = META_ADS_CONFIG.ACCESS_TOKEN;
  }

  // Verificar se deve usar dados diários (para períodos menores ou iguais a 30 dias)
  private shouldUseDailyData(startDate: string, endDate: string): boolean {
    try {
      const start = new Date(startDate + 'T00:00:00');
      const end = new Date(endDate + 'T23:59:59');
      const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      // Usar dados diários se o período for menor ou igual a 30 dias
      return diffDays <= 30;
    } catch {
      return false;
    }
  }

  // Validar datas para evitar erros na API
  private validateDates(startDate: string, endDate: string): boolean {
    try {
      const start = new Date(startDate + 'T00:00:00');
      const end = new Date(endDate + 'T23:59:59');
      const now = new Date();
      
      // Não permitir datas futuras (permitir até hoje)
      if (start > now || end > now) {
        console.warn('⚠️ Datas futuras detectadas:', { startDate, endDate, now: now.toISOString().split('T')[0] });
        return false;
      }
      
      // Data de início deve ser menor ou igual à data de fim
      if (start > end) {
        console.warn('⚠️ Data de início maior que data de fim:', { startDate, endDate });
        return false;
      }
      
      // Validar formato de data (YYYY-MM-DD)
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
        console.warn('⚠️ Formato de data inválido:', { startDate, endDate });
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Erro ao validar datas:', error);
      return false;
    }
  }

  // Obter métricas da conta (agregadas)
  async getAccountMetrics(
    startDate: string,
    endDate: string
  ): Promise<MetaAdsMetrics[]> {
    return this.withRetry(async () => {
      if (!this.accessToken || !this.adAccountId) {
        throw new Error('Configuração do Meta Ads não encontrada');
      }

      // Validar datas (apenas verificar, não ajustar automaticamente)
      if (!this.validateDates(startDate, endDate)) {
        console.warn('⚠️ Datas inválidas detectadas, mas usando mesmo assim:', { startDate, endDate });
        // Não ajustar automaticamente - deixar a API do Meta Ads lidar com isso
      }

      // Sempre usar time_increment=1 para obter dados diários e poder filtrar corretamente
      const params: any = {
        access_token: META_ADS_CONFIG.ACCESS_TOKEN,
        // Incluir actions para capturar leads (formulários e WhatsApp)
        fields: 'spend,impressions,clicks,actions,date_start,date_stop',
        level: 'account',
        // Usar time_range para filtrar o período específico
        time_range: JSON.stringify({
          since: startDate,
          until: endDate
        }),
        // Sempre usar time_increment=1 para obter dados diários e filtrar corretamente
        time_increment: 1,
        limit: 100
      };

      console.log('Fazendo requisição para:', `${this.baseURL}/${META_ADS_CONFIG.API_VERSION}/${this.adAccountId}/insights`);
      console.log('Parâmetros:', params);

      const response = await axios.get(
        `${this.baseURL}/${META_ADS_CONFIG.API_VERSION}/${this.adAccountId}/insights`,
        { params }
      );

      console.log('✅ Resposta da API Meta Ads recebida');
      console.log('Status:', response.status);
      console.log('Dados:', response.data?.data?.length || 0, 'períodos encontrados');

      // Verificar se há erro na resposta
      if (response.data.error) {
        console.error('❌ Erro na resposta da API Meta Ads:', response.data.error);
        throw new Error(response.data.error.message || 'Erro na API do Meta Ads');
      }

      // Se não há dados para o período, retornar array vazio
      if (!response.data.data || response.data.data.length === 0) {
        console.log('📊 Nenhum dado encontrado para o período:', startDate, 'até', endDate);
        return [];
      }

      // Processar dados para calcular métricas
      let metrics = this.processMetricsData(response.data.data);
      
      // Filtrar métricas que estão dentro do período solicitado
      // (a API pode retornar dados de períodos adjacentes)
      const startDateObj = new Date(startDate + 'T00:00:00');
      const endDateObj = new Date(endDate + 'T23:59:59');
      
      metrics = metrics.filter(metric => {
        if (!metric.date_start) return false;
        const metricDate = new Date(metric.date_start + 'T00:00:00');
        const isInRange = metricDate >= startDateObj && metricDate <= endDateObj;
        if (!isInRange) {
          console.log(`⏭️ Ignorando métrica fora do período: ${metric.date_start} (período solicitado: ${startDate} até ${endDate})`);
        }
        return isInRange;
      });
      
      console.log(`📊 Métricas processadas: ${metrics.length} períodos (filtradas para ${startDate} até ${endDate})`);
      if (metrics.length > 0) {
        const totalSpend = metrics.reduce((sum, m) => sum + m.spend, 0);
        const totalLeads = metrics.reduce((sum, m) => sum + m.leads, 0);
        console.log(`💰 Total do período: R$ ${totalSpend.toFixed(2)} investido, ${totalLeads} leads gerados`);
        metrics.forEach((metric, index) => {
          console.log(`  Dia ${index + 1} (${metric.date_start}): R$ ${metric.spend.toFixed(2)} investido, ${metric.leads} leads gerados`);
        });
      } else {
        console.log(`⚠️ Nenhuma métrica encontrada para o período ${startDate} até ${endDate}`);
      }
      
      return metrics;
    });
  }

  // Obter métricas de campanhas específicas (para detalhamento)
  async getCampaignMetrics(
    startDate: string,
    endDate: string,
    campaignId?: string
  ): Promise<MetaAdsMetrics[]> {
    return this.withRetry(async () => {
      if (!this.accessToken || !this.adAccountId) {
        throw new Error('Configuração do Meta Ads não encontrada');
      }

      const endpoint = campaignId 
        ? `/${campaignId}/insights`
        : `/${this.adAccountId}/insights`;

      const params = {
        access_token: this.accessToken,
        fields: 'spend,impressions,clicks,actions,date_start,date_stop',
        time_range: JSON.stringify({
          since: startDate,
          until: endDate
        }),
        limit: 100
      };

      const response = await axios.get(`${this.baseURL}/${META_ADS_CONFIG.API_VERSION}${endpoint}`, {
        params
      });

      // Processar dados para calcular métricas
      const metrics = this.processMetricsData(response.data.data);
      return metrics;
    });
  }

  // Obter lista de campanhas com gasto no período específico
  async getCampaigns(
    startDate?: string,
    endDate?: string
  ): Promise<MetaAdsCampaign[]> {
    try {
      if (!this.accessToken || !this.adAccountId) {
        throw new Error('Configuração do Meta Ads não encontrada');
      }

      // Se não foram fornecidas datas, usar período padrão (últimos 30 dias)
      if (!startDate || !endDate) {
        const end = new Date();
        const start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
        startDate = start.toISOString().split('T')[0];
        endDate = end.toISOString().split('T')[0];
      }

      const params = {
        access_token: this.accessToken,
        fields: 'id,name,status,objective,insights{spend,impressions,clicks,actions}',
        limit: 100
      };

      const response = await axios.get(
        `${this.baseURL}/${META_ADS_CONFIG.API_VERSION}/${this.adAccountId}/campaigns`,
        { params }
      );

      // Processar campanhas e filtrar apenas as que tiveram gasto no período
      const campaigns = this.processCampaignsData(response.data.data);
      
      // Filtrar apenas campanhas com gasto > 0 no período
      const campaignsWithSpend = campaigns.filter(campaign => campaign.spend > 0);
      
      console.log(`Total de campanhas: ${campaigns.length}, Campanhas com gasto: ${campaignsWithSpend.length}`);
      
      return campaignsWithSpend;
    } catch (error) {
      console.error('Erro ao obter campanhas do Meta Ads:', error);
      throw error;
    }
  }

  // Obter campanhas com insights específicos do período
  async getCampaignsWithInsights(
    startDate: string,
    endDate: string
  ): Promise<MetaAdsCampaign[]> {
    try {
      if (!this.accessToken || !this.adAccountId) {
        throw new Error('Configuração do Meta Ads não encontrada');
      }

      const params = {
        access_token: this.accessToken,
        fields: 'id,name,status,objective,insights{spend,impressions,clicks,actions}',
        limit: 100
      };

      const response = await axios.get(
        `${this.baseURL}/${META_ADS_CONFIG.API_VERSION}/${this.adAccountId}/campaigns`,
        { params }
      );

      // Para cada campanha, buscar insights específicos do período
      const campaignsWithInsights = await Promise.all(
        response.data.data.map(async (campaign: { id: string; name: string; status: string; objective: string }) => {
          try {
            // Buscar insights específicos da campanha para o período
            const campaignInsights = await this.getCampaignInsights(campaign.id, startDate, endDate);
            
            return {
              id: campaign.id,
              name: campaign.name,
              status: campaign.status,
              objective: campaign.objective,
              spend: campaignInsights.spend,
              impressions: campaignInsights.impressions,
              clicks: campaignInsights.clicks,
              leads: campaignInsights.leads
            };
          } catch (error) {
            console.log(`Erro ao buscar insights da campanha ${campaign.id}:`, error);
            // Retornar campanha com valores zerados se houver erro
            return {
              id: campaign.id,
              name: campaign.name,
              status: campaign.status,
              objective: campaign.objective,
              spend: 0,
              impressions: 0,
              clicks: 0,
              leads: 0
            };
          }
        })
      );

      return campaignsWithInsights;
    } catch (error) {
      console.error('Erro ao obter campanhas com insights:', error);
      throw error;
    }
  }

  // Obter insights específicos de uma campanha para um período
  private async getCampaignInsights(
    campaignId: string,
    startDate: string,
    endDate: string
  ): Promise<{
    spend: number;
    impressions: number;
    clicks: number;
    leads: number;
  }> {
    try {
      const params = {
        access_token: this.accessToken,
        fields: 'spend,impressions,clicks,actions',
        time_range: JSON.stringify({
          since: startDate,
          until: endDate
        }),
        limit: 100
      };

      const response = await axios.get(
        `${this.baseURL}/${META_ADS_CONFIG.API_VERSION}/${campaignId}/insights`,
        { params }
      );

      if (!response.data.data || response.data.data.length === 0) {
        return { spend: 0, impressions: 0, clicks: 0, leads: 0 };
      }

      // Agregar dados de todos os dias do período
      const aggregated = response.data.data.reduce((acc: { spend: number; impressions: number; clicks: number; actions: any[] }, day: { spend?: string; impressions?: string; clicks?: string; actions?: any[] }) => ({
        spend: acc.spend + parseFloat(day.spend || '0'),
        impressions: acc.impressions + parseInt(day.impressions || '0'),
        clicks: acc.clicks + parseInt(day.clicks || '0'),
        actions: [...(acc.actions || []), ...(day.actions || [])]
      }), { spend: 0, impressions: 0, clicks: 0, actions: [] });

      return {
        spend: aggregated.spend,
        impressions: aggregated.impressions,
        clicks: aggregated.clicks,
        leads: this.extractLeadsFromActions(aggregated.actions)
      };
    } catch (error) {
      console.error(`Erro ao buscar insights da campanha ${campaignId}:`, error);
      return { spend: 0, impressions: 0, clicks: 0, leads: 0 };
    }
  }

  // Obter métricas em tempo real da CONTA INTEIRA (últimas 24h)
  async getRealTimeMetrics(): Promise<MetaAdsMetrics> {
    try {
      const endDate = new Date().toISOString().split('T')[0];
      const startDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      const metrics = await this.withRetry(() => this.getAccountMetrics(startDate, endDate));
      
      // Somar métricas de todos os dias
      return this.aggregateMetrics(metrics);

    } catch (error) {
      console.error('Erro ao obter métricas em tempo real:', error);
      throw error;
    }
  }

  // Obter resumo total da conta (todas as campanhas)
  async getAccountSummary(
    startDate: string,
    endDate: string
  ): Promise<{
    totalSpend: number;
    totalImpressions: number;
    totalClicks: number;
    totalLeads: number;
    averageCPC: number;
    averageCPM: number;
    averageCTR: number;
    campaignCount: number;
  }> {
    try {
      // Buscar campanhas com insights do período específico
      const campaigns: MetaAdsCampaign[] = await this.withRetry(() => this.getCampaignsWithInsights(startDate, endDate));
      
      // Filtrar apenas campanhas com gasto > 0
      const activeCampaigns = campaigns.filter((campaign: MetaAdsCampaign) => campaign.spend > 0);
      
      // Calcular totais
      const totalSpend = activeCampaigns.reduce((sum: number, campaign: MetaAdsCampaign) => sum + campaign.spend, 0);
      const totalImpressions = activeCampaigns.reduce((sum: number, campaign: MetaAdsCampaign) => sum + campaign.impressions, 0);
      const totalClicks = activeCampaigns.reduce((sum: number, campaign: MetaAdsCampaign) => sum + campaign.clicks, 0);
      const totalLeads = activeCampaigns.reduce((sum: number, campaign: MetaAdsCampaign) => sum + campaign.leads, 0);
      
      // Calcular médias
      const averageCPC = totalClicks > 0 ? totalSpend / totalClicks : 0;
      const averageCPM = totalImpressions > 0 ? (totalSpend / totalImpressions) * 1000 : 0;
      const averageCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
      
      console.log(`Resumo do período ${startDate} até ${endDate}:`);
      console.log(`- Total gasto: R$ ${totalSpend.toFixed(2)}`);
      console.log(`- Campanhas ativas: ${activeCampaigns.length}`);
      console.log(`- Total impressões: ${totalImpressions}`);
      console.log(`- Total cliques: ${totalClicks}`);
      
      return {
        totalSpend,
        totalImpressions,
        totalClicks,
        totalLeads,
        averageCPC,
        averageCPM,
        averageCTR,
        campaignCount: activeCampaigns.length
      };

    } catch (error) {
      console.error('Erro ao obter resumo da conta:', error);
      throw error;
    }
  }

  // Processar dados brutos da API
  private processMetricsData(rawData: { actions?: { action_type: string; value: number | string }[]; [key: string]: any }[]): MetaAdsMetrics[] {
    if (!rawData || !Array.isArray(rawData)) {
      return [];
    }
    
    return rawData.map(item => {
      // Extrair ações (leads) dos dados - incluir formulários e WhatsApp
      const actions = item.actions || [];
      const leads = this.extractLeadsFromActions(actions);

      const spend = parseFloat(item.spend) || 0;
      const clicks = parseInt(item.clicks) || 0;
      const impressions = parseInt(item.impressions) || 0;

      return {
        spend,
        impressions,
        clicks,
        leads,
        cpc: clicks > 0 ? spend / clicks : 0,
        cpm: impressions > 0 ? (spend / impressions) * 1000 : 0,
        ctr: impressions > 0 ? (clicks / impressions) * 100 : 0,
        date_start: item.date_start || '',
        date_stop: item.date_stop || ''
      };
    });
  }

  // Processar dados de campanhas
  private processCampaignsData(rawData: { id: string; name: string; status: string; objective: string; insights?: { data?: { spend?: string; impressions?: string; clicks?: string; actions?: { action_type: string; value: number }[] }[] } }[]): MetaAdsCampaign[] {
    return rawData.map(campaign => {
      const insights = campaign.insights?.data?.[0] || {};
      
      // Se não há insights, retornar campanha com valores zerados
      if (!insights.spend) {
        return {
          id: campaign.id,
          name: campaign.name,
          status: campaign.status,
          objective: campaign.objective,
          spend: 0,
          impressions: 0,
          clicks: 0,
          leads: 0
        };
      }
      
      return {
        id: campaign.id,
        name: campaign.name,
        status: campaign.status,
        objective: campaign.objective,
        spend: parseFloat(insights.spend || '0') || 0,
        impressions: parseInt(insights.impressions || '0') || 0,
        clicks: parseInt(insights.clicks || '0') || 0,
        leads: this.extractLeadsFromActions(insights.actions || [])
      };
    });
  }

  // Extrair leads das ações (incluindo formulários e WhatsApp)
  private extractLeadsFromActions(actions: { action_type: string; value: number | string }[]): number {
    if (!actions || !Array.isArray(actions)) {
      return 0;
    }
    
    // Leads podem vir de:
    // - 'lead' = formulário de lead
    // - 'message_conversations_started' ou 'messaging_conversation_started' = conversa iniciada (WhatsApp)
    // - 'offsite_conversion' = conversões offline
    // - 'complete_registration' = registro completo
    const leadActions = actions.filter(action => 
      action.action_type === 'lead' || 
      action.action_type === 'message_conversations_started' ||
      action.action_type === 'messaging_conversation_started' ||
      action.action_type === 'offsite_conversion' ||
      action.action_type === 'complete_registration'
    );
    
    // Garantir que os valores sejam números, não strings (evitar concatenação)
    return leadActions.reduce((sum, action) => {
      const value = typeof action.value === 'string' ? parseFloat(action.value) || 0 : (action.value || 0);
      return sum + value;
    }, 0);
  }

  // Agregar métricas de múltiplos dias
  private aggregateMetrics(metrics: MetaAdsMetrics[]): MetaAdsMetrics {
    return metrics.reduce((acc, metric) => ({
      spend: acc.spend + metric.spend,
      impressions: acc.impressions + metric.impressions,
      clicks: acc.clicks + metric.clicks,
      leads: acc.leads + metric.leads,
      cpc: 0, // Será recalculado
      cpm: 0, // Será recalculado
      ctr: 0, // Será recalculado
      date_start: metrics[0]?.date_start || '',
      date_stop: metrics[metrics.length - 1]?.date_stop || ''
    }), {
      spend: 0,
      impressions: 0,
      clicks: 0,
      leads: 0,
      cpc: 0,
      cpm: 0,
      ctr: 0,
      date_start: '',
      date_stop: ''
    });
  }

  // Testar conexão com a API (método simples)
  async testConnection(): Promise<boolean> {
    try {
      console.log('🔍 MetaAdsService.testConnection - Iniciando...');
      console.log('🔍 Access Token presente:', !!this.accessToken);
      console.log('🔍 AD Account ID presente:', !!this.adAccountId);
      console.log('🔍 AD Account ID valor:', this.adAccountId);
      console.log('🔍 Base URL:', this.baseURL);
      console.log('🔍 API Version:', META_ADS_CONFIG.API_VERSION);
      
      if (!this.accessToken || !this.adAccountId) {
        const errorMsg = `Configuração incompleta: Token=${!!this.accessToken}, AccountID=${!!this.adAccountId}, AccountIDValue=${this.adAccountId}`;
        console.error('❌', errorMsg);
        throw new Error(errorMsg);
      }

      const params = {
        access_token: this.accessToken,
        fields: 'id,name,account_status'
      };

      const url = `${this.baseURL}/${META_ADS_CONFIG.API_VERSION}/${this.adAccountId}`;
      console.log('🌐 Testando conexão com Meta Ads...');
      console.log('📡 URL completa:', url);
      console.log('🔑 Token (primeiros 15 chars):', this.accessToken.substring(0, 15) + '...');
      console.log('📋 Parâmetros (sem token):', { fields: params.fields });

      const response = await axios.get(url, { params });

      console.log('✅ Resposta HTTP recebida:', {
        status: response.status,
        statusText: response.statusText,
        hasData: !!response.data
      });
      console.log('📊 Dados da resposta:', JSON.stringify(response.data, null, 2));

      if (response.data && response.data.account_status === 1) {
        console.log('✅✅✅ Conexão bem-sucedida!');
        console.log('📊 Dados da conta:', response.data);
        return true;
      } else {
        const errorMsg = `Status da conta inválido. Status recebido: ${response.data?.account_status || 'N/A'}. Dados: ${JSON.stringify(response.data)}`;
        console.error('❌', errorMsg);
        throw new Error(errorMsg);
      }

    } catch (error: any) {
      console.error('❌❌❌ Erro ao testar conexão com Meta Ads:');
      console.error('❌ Tipo do erro:', error?.constructor?.name || typeof error);
      console.error('❌ Mensagem:', error?.message || 'Sem mensagem');
      console.error('❌ Stack:', error?.stack);
      
      if (axios.isAxiosError(error)) {
        console.error('❌ É um erro Axios');
        console.error('❌ Status HTTP:', error.response?.status);
        console.error('❌ Status Text:', error.response?.statusText);
        console.error('❌ Dados do erro:', JSON.stringify(error.response?.data, null, 2));
        console.error('❌ URL tentada:', error.config?.url);
        console.error('❌ Método:', error.config?.method);
        console.error('❌ Headers:', JSON.stringify(error.config?.headers, null, 2));
        
        // Se for erro de autenticação, logar especificamente
        if (error.response?.status === 401 || error.response?.status === 403) {
          const errorMsg = '🔐 Erro de autenticação: Token do Meta Ads inválido ou expirado';
          console.error(errorMsg);
          throw new Error(errorMsg);
        }
        
        // Se for erro 400, pode ser Account ID inválido ou problema de permissões
        if (error.response?.status === 400) {
          const apiError = error.response?.data?.error || error.response?.data;
          let errorMsg = '';
          
          // Extrair mensagem de erro mais específica
          if (apiError?.error?.message) {
            errorMsg = apiError.error.message;
          } else if (apiError?.error?.error_user_msg) {
            errorMsg = apiError.error.error_user_msg;
          } else if (apiError?.message) {
            errorMsg = apiError.message;
          } else {
            errorMsg = `Erro na requisição: ${JSON.stringify(apiError)}`;
          }
          
          // Adicionar contexto sobre Account ID
          const fullErrorMsg = `Erro da API Meta Ads: ${errorMsg}\n\nAccount ID usado: ${this.adAccountId}\n\nPossíveis causas:\n- O token não tem acesso a esta conta\n- A conta está inativa ou desativada\n- O Account ID está incorreto\n- Falta de permissões no token (ads_read, ads_management)`;
          
          console.error('🔐', fullErrorMsg);
          throw new Error(fullErrorMsg);
        }
        
        // Erro genérico da API
        const apiError = error.response?.data?.error?.message || 
                        error.response?.data?.error?.error_user_msg ||
                        error.response?.data?.error ||
                        error.response?.data?.message || 
                        'Erro desconhecido da API';
        throw new Error(`Erro da API Meta Ads (${error.response?.status}): ${apiError}`);
      }
      
      // Re-throw o erro para ser capturado pela API route
      throw error;
    }
  }

  // Método com retry automático para operações que falham
  private async withRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    delay: number = 1000
  ): Promise<T> {
    let lastError: Error | unknown;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        
        // Se for erro de conexão, tentar reconectar
        if (axios.isAxiosError(error) && error.response?.status === 400) {
          console.log(`Tentativa ${attempt}/${maxRetries} falhou, tentando reconectar...`);
          
          // Testar conexão antes de tentar novamente
          const isConnected = await this.testConnection();
          if (!isConnected) {
            console.log('Falha na reconexão, aguardando antes da próxima tentativa...');
            await new Promise(resolve => setTimeout(resolve, delay * attempt));
            continue;
          }
        }
        
        if (attempt === maxRetries) {
          throw lastError;
        }
        
        console.log(`Tentativa ${attempt}/${maxRetries} falhou, aguardando ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw lastError;
  }
}

// Exportar a classe para permitir criar novas instâncias
export { MetaAdsService };
