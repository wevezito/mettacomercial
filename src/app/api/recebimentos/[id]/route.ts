import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { RecebimentoCreate } from '@/lib/types/database';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  try {
    const id = parseInt(params.id);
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
      body.installments = 1;
    }

    const update = db.prepare(`
      UPDATE recebimentos 
      SET client_name = ?, receipt_date = ?, amount = ?, bank = ?, 
          payment_method = ?, installments = ?, payment_type = ?, 
          squad_id = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `);

    update.run(
      body.client_name,
      body.receipt_date,
      body.amount,
      body.bank,
      body.payment_method,
      body.installments || 1,
      body.payment_type,
      body.squad_id || null,
      body.notes || null,
      id
    );

    const updatedRecebimento = db.prepare('SELECT * FROM recebimentos WHERE id = ?').get(id);

    return NextResponse.json({
      success: true,
      data: updatedRecebimento
    });
  } catch (error: any) {
    console.error('Erro ao atualizar recebimento:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erro ao atualizar recebimento',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  try {
    const id = parseInt(params.id);

    const deleteStmt = db.prepare('DELETE FROM recebimentos WHERE id = ?');
    deleteStmt.run(id);

    return NextResponse.json({
      success: true,
      message: 'Recebimento deletado com sucesso'
    });
  } catch (error: any) {
    console.error('Erro ao deletar recebimento:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erro ao deletar recebimento',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

