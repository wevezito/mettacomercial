import { NextRequest, NextResponse } from 'next/server';
import { MetaAdsService } from '@/lib/services/meta-ads-service';
import { validateMetaAdsConfig } from '@/lib/meta-ads-config';

// Criar instância do serviço (será recriada a cada request para pegar AD_ACCOUNT_ID atualizado)
function getMetaAdsService() {
  return new MetaAdsService();
}

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 API Meta Ads - Verificando configuração...');
    
    // Validar configuração
    if (!validateMetaAdsConfig()) {
      console.error('❌ Configuração do Meta Ads inválida');
      return NextResponse.json(
        { 
          success: false,
          error: 'Configuração do Meta Ads não encontrada',
          details: 'Verifique se ACCESS_TOKEN e AD_ACCOUNT_ID estão configurados'
        },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const campaignId = searchParams.get('campaignId');
    
    console.log('📋 Ação solicitada:', action);
    console.log('📅 Período:', { startDate, endDate });

    switch (action) {
      case 'account-metrics':
        if (!startDate || !endDate) {
          return NextResponse.json(
            { error: 'Datas de início e fim são obrigatórias' },
            { status: 400 }
          );
        }

        try {
          console.log('📊 API Route - Buscando métricas do Meta Ads...', { startDate, endDate });
          
          // Buscar métricas da CONTA INTEIRA
          const accountMetrics = await getMetaAdsService().getAccountMetrics(
            startDate,
            endDate
          );

          console.log('✅ API Route - Métricas recebidas:', {
            quantidade: Array.isArray(accountMetrics) ? accountMetrics.length : 'não é array',
            dados: accountMetrics
          });

          // Calcular totais para debug
          if (Array.isArray(accountMetrics) && accountMetrics.length > 0) {
            const totalSpend = accountMetrics.reduce((sum, m) => sum + (m.spend || 0), 0);
            const totalLeads = accountMetrics.reduce((sum, m) => sum + (m.leads || 0), 0);
            console.log('💰 API Route - Total Spend:', totalSpend);
            console.log('👥 API Route - Total Leads:', totalLeads);
          } else {
            console.warn('⚠️ API Route - Nenhuma métrica retornada ou array vazio');
          }

          return NextResponse.json({ success: true, data: accountMetrics });
        } catch (error: any) {
          console.error('❌ API Route - Erro ao buscar métricas da conta:', error);
          console.error('❌ Stack:', error?.stack);
          console.error('❌ Mensagem:', error?.message);
          
          if (error instanceof Error && error.message.includes('Invalid OAuth access token')) {
            return NextResponse.json(
              { 
                error: 'Token do Meta Ads inválido ou expirado. Entre em contato com o administrador.',
                details: 'OAuth token inválido'
              },
              { status: 401 }
            );
          }
          
          return NextResponse.json(
            { 
              success: false,
              error: 'Erro ao buscar dados do Meta Ads',
              details: error instanceof Error ? error.message : 'Erro desconhecido'
            },
            { status: 500 }
          );
        }

      case 'metrics':
        if (!startDate || !endDate) {
          return NextResponse.json(
            { error: 'Datas de início e fim são obrigatórias' },
            { status: 400 }
          );
        }

        try {
          const metrics = await getMetaAdsService().getCampaignMetrics(
            startDate,
            endDate,
            campaignId || undefined
          );

          return NextResponse.json({ success: true, data: metrics });
        } catch (error) {
          console.error('Erro ao buscar métricas:', error);
          return NextResponse.json(
            { 
              error: 'Erro ao buscar métricas de campanhas',
              details: error instanceof Error ? error.message : 'Erro desconhecido'
            },
            { status: 500 }
          );
        }

      case 'campaigns':
        // Buscar campanhas com gasto no período
        const campaignStartDate = searchParams.get('startDate');
        const campaignEndDate = searchParams.get('endDate');
        
        if (!campaignStartDate || !campaignEndDate) {
          return NextResponse.json(
            { error: 'Datas de início e fim são obrigatórias para campanhas' },
            { status: 400 }
          );
        }
        
        try {
          const campaigns = await getMetaAdsService().getCampaigns(campaignStartDate, campaignEndDate);
          return NextResponse.json({
            success: true,
            data: campaigns
          });
        } catch (error) {
          console.error('Erro ao buscar campanhas:', error);
          return NextResponse.json(
            { 
              error: 'Erro ao buscar campanhas',
              details: error instanceof Error ? error.message : 'Erro desconhecido'
            },
            { status: 500 }
          );
        }

      case 'realtime':
        try {
          const realtimeMetrics = await getMetaAdsService().getRealTimeMetrics();
          return NextResponse.json({ success: true, data: realtimeMetrics });
        } catch (error) {
          console.error('Erro ao buscar métricas em tempo real:', error);
          return NextResponse.json(
            { 
              error: 'Erro ao buscar métricas em tempo real',
              details: error instanceof Error ? error.message : 'Erro desconhecido'
            },
            { status: 500 }
          );
        }

      case 'account-summary':
        if (!startDate || !endDate) {
          return NextResponse.json(
            { error: 'Datas de início e fim são obrigatórias' },
            { status: 400 }
          );
        }

        try {
          // Buscar resumo completo da conta
          const accountSummary = await getMetaAdsService().getAccountSummary(
            startDate,
            endDate
          );

          return NextResponse.json({ success: true, data: accountSummary });
        } catch (error) {
          console.error('Erro ao buscar resumo da conta:', error);
          return NextResponse.json(
            { 
              error: 'Erro ao buscar resumo da conta',
              details: error instanceof Error ? error.message : 'Erro desconhecido'
            },
            { status: 500 }
          );
        }

      case 'test':
        try {
          console.log('🧪 API Meta Ads - Iniciando teste de conexão...');
          const metaAdsService = getMetaAdsService();
          console.log('✅ Serviço Meta Ads criado');
          
          const isConnected = await metaAdsService.testConnection();
          console.log('📊 Resultado do teste:', isConnected);
          
          return NextResponse.json({ 
            success: true, 
            connected: isConnected,
            message: isConnected ? 'Conexão bem-sucedida' : 'Falha na conexão'
          });
        } catch (error: any) {
          console.error('❌ Erro ao testar conexão na API:');
          console.error('❌ Tipo:', error?.constructor?.name || typeof error);
          console.error('❌ Mensagem:', error?.message || 'Sem mensagem');
          console.error('❌ Stack:', error?.stack);
          console.error('❌ Detalhes completos:', JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
          
          return NextResponse.json(
            { 
              success: false,
              connected: false,
              error: error?.message || 'Erro ao testar conexão',
              details: error?.response?.data || error?.data || 'Sem detalhes adicionais'
            },
            { status: 500 }
          );
        }

      default:
        return NextResponse.json(
          { error: 'Ação não especificada' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Erro geral na API do Meta Ads:', error);
    return NextResponse.json(
      { 
        error: 'Erro interno do servidor',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, data } = body;

    switch (action) {
      case 'sync':
        // Sincronizar dados da CONTA INTEIRA
        const endDate = new Date().toISOString().split('T')[0];
        const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        
        const [accountMetrics, campaigns] = await Promise.all([
          getMetaAdsService().getAccountMetrics(startDate, endDate),
          getMetaAdsService().getCampaigns(startDate, endDate)
        ]);
        
        return NextResponse.json({
          success: true,
          data: {
            accountMetrics,
            campaigns,
            syncedAt: new Date().toISOString()
          }
        });

      case 'account-summary':
        if (!data?.startDate || !data?.endDate) {
          return NextResponse.json(
            { error: 'Datas de início e fim são obrigatórias' },
            { status: 400 }
          );
        }
        
        const accountSummary = await getMetaAdsService().getAccountSummary(
          data.startDate,
          data.endDate
        );
        
        return NextResponse.json({
          success: true,
          data: accountSummary
        });

      default:
        return NextResponse.json(
          { error: 'Ação não suportada' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Erro na API POST do Meta Ads:', error);
    return NextResponse.json(
      { 
        error: 'Erro interno do servidor',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      },
      { status: 500 }
    );
  }
}
