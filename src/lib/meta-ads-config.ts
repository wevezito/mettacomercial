// Configuração para integração com Meta Ads - Metta Assessoria
// Função para buscar AD_ACCOUNT_ID do banco de dados
async function getMetaAdsAccountId(): Promise<string> {
  try {
    // Importação dinâmica para evitar problemas de SSR
    if (typeof window === 'undefined') {
      // Server-side: buscar do banco
      const db = (await import('./db')).default;
      const setting = db.prepare('SELECT value FROM settings WHERE key = ?').get('meta_ads_account_id') as { value: string } | undefined;
      return setting?.value || process.env.META_AD_ACCOUNT_ID || 'act_1379383149812170';
    }
    // Client-side: retornar valor padrão (será atualizado via API)
    return process.env.NEXT_PUBLIC_META_AD_ACCOUNT_ID || 'act_1379383149812170';
  } catch (error) {
    console.error('Erro ao buscar AD_ACCOUNT_ID:', error);
    return process.env.META_AD_ACCOUNT_ID || 'act_1379383149812170';
  }
}

export const META_ADS_CONFIG = {
  // App ID do Facebook da Metta (novo app com permissões corretas)
  APP_ID: process.env.META_APP_ID || '2000834190790367',
  
  // App Secret da Metta
  APP_SECRET: process.env.META_APP_SECRET || '5ca4295a23c7093704e0325bef355c8e',
  
  // Access Token da Metta (novo token com permissões ads_management, ads_read, read_insights)
  ACCESS_TOKEN: process.env.META_ACCESS_TOKEN || 'EAAcbv4MyTt8BP3DNt4n2UjVl71mpsvy3zAx0IIZAj80Hsoc3vt0swZCQ1y5tYZCVSaSqSLjBfEGq4BZAMOZCQEWoupn4NCgQTqmQzfy533oZA70tQvsA18Cnf5a4JtCFoObXQ8Yz1hl3dbWNM5cgZCSwqfcpyZCb80V0152XJp0m4vKZCjIjAxFLK4lThkqUMnM48oZABX37ArKvNokwyAIR2M60LIENQgKp8vZB6Yi3NbqdvZC6Lza1TWC5lqaAUuswnOdISvlxwJcz5qATju5tuM2t',
  
  // ID da conta de anúncios da Metta (buscado do banco de dados)
  // Usar getMetaAdsAccountId() para buscar valor atualizado
  AD_ACCOUNT_ID: 'act_1379383149812170', // Valor padrão, será sobrescrito dinamicamente
  
  // ID da Business Manager da Metta
  BUSINESS_MANAGER_ID: process.env.META_BUSINESS_MANAGER_ID || '118173437273453',
  
  // Versão da API
  API_VERSION: 'v19.0',
  
  // Base URL da API
  BASE_URL: 'https://graph.facebook.com',
};

// Tipos para dados do Meta Ads
export interface MetaAdsMetrics {
  spend: number; // Valor investido
  impressions: number; // Impressões
  clicks: number; // Cliques
  leads: number; // Leads gerados (via pixel ou conversões)
  cpc: number; // Custo por clique
  cpm: number; // Custo por mil impressões
  ctr: number; // Taxa de clique
  date_start: string; // Data de início
  date_stop: string; // Data de fim
}

export interface MetaAdsCampaign {
  id: string;
  name: string;
  status: string;
  objective: string;
  spend: number;
  impressions: number;
  clicks: number;
  leads: number;
}

// Função para validar configuração
export function validateMetaAdsConfig(): boolean {
  return !!(
    META_ADS_CONFIG.APP_ID &&
    META_ADS_CONFIG.ACCESS_TOKEN &&
    META_ADS_CONFIG.AD_ACCOUNT_ID
  );
}
