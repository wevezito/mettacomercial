// Tipos para o banco de dados

export interface Squad {
  id: number;
  name: string;
  commercial_goal: number;
  created_at: string;
  updated_at: string;
}

export interface Recebimento {
  id: number;
  client_name: string;
  receipt_date: string;
  amount: number;
  bank: 'Conta simples' | 'Asaas';
  payment_method: 'Pix' | 'Cartão de crédito';
  installments: number; // 1-12 para cartão
  payment_type: 'Novo cliente' | 'Renovação' | 'Serviço';
  squad_id: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RecebimentoCreate {
  client_name: string;
  receipt_date: string;
  amount: number;
  bank: 'Conta simples' | 'Asaas';
  payment_method: 'Pix' | 'Cartão de crédito';
  installments?: number;
  payment_type: 'Novo cliente' | 'Renovação' | 'Serviço';
  squad_id: number | null;
  notes?: string;
}

export interface SquadCreate {
  name: string;
  commercial_goal: number;
}

