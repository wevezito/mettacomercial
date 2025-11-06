import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { RecebimentoCreate } from '@/lib/types/database';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const squadId = searchParams.get('squadId');

    let query = 'SELECT * FROM recebimentos WHERE 1=1';
    const params: any[] = [];

    if (startDate && endDate) {
      query += ' AND receipt_date >= ? AND receipt_date <= ?';
      params.push(startDate, endDate);
    }

    if (squadId) {
      query += ' AND squad_id = ?';
      params.push(squadId);
    }

    query += ' ORDER BY receipt_date DESC';

    const recebimentos = db.prepare(query).all(...params);

    return NextResponse.json({
      success: true,
      data: recebimentos
    });
  } catch (error: any) {
    console.error('Erro ao buscar recebimentos:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erro ao buscar recebimentos',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: RecebimentoCreate = await request.json();

    // Validar dados
    if (!body.client_name || !body.receipt_date || !body.amount || !body.bank || !body.payment_method || !body.payment_type) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Campos obrigatórios faltando' 
        },
        { status: 400 }
      );
    }

    // Validar installments para cartão
    if (body.payment_method === 'Cartão de crédito') {
      if (!body.installments || body.installments < 1 || body.installments > 12) {
        return NextResponse.json(
          { 
            success: false,
            error: 'Parcelas devem ser entre 1 e 12' 
          },
          { status: 400 }
        );
      }
    } else {
      body.installments = 1; // Pix sempre 1x
    }

    const insert = db.prepare(`
      INSERT INTO recebimentos 
      (client_name, receipt_date, amount, bank, payment_method, installments, payment_type, squad_id, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insert.run(
      body.client_name,
      body.receipt_date,
      body.amount,
      body.bank,
      body.payment_method,
      body.installments || 1,
      body.payment_type,
      body.squad_id || null,
      body.notes || null
    );

    const newRecebimento = db.prepare('SELECT * FROM recebimentos WHERE id = ?').get(result.lastInsertRowid);

    return NextResponse.json({
      success: true,
      data: newRecebimento
    }, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao criar recebimento:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erro ao criar recebimento',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

