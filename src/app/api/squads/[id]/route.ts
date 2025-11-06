import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { SquadCreate } from '@/lib/types/database';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  try {
    const id = parseInt(params.id);
    const body: SquadCreate = await request.json();

    if (!body.name || !body.commercial_goal) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Nome e meta comercial são obrigatórios' 
        },
        { status: 400 }
      );
    }

    // Verificar se já existe outro squad com mesmo nome
    const existing = db.prepare('SELECT id FROM squads WHERE name = ? AND id != ?').get(body.name, id);
    if (existing) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Já existe outro squad com este nome' 
        },
        { status: 400 }
      );
    }

    const update = db.prepare('UPDATE squads SET name = ?, commercial_goal = ?, updated_at = datetime(\'now\') WHERE id = ?');
    update.run(body.name, body.commercial_goal, id);

    const updatedSquad = db.prepare('SELECT * FROM squads WHERE id = ?').get(id);

    return NextResponse.json({
      success: true,
      data: updatedSquad
    });
  } catch (error: any) {
    console.error('Erro ao atualizar squad:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erro ao atualizar squad',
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

    // Verificar se há recebimentos associados
    const recebimentos = db.prepare('SELECT COUNT(*) as count FROM recebimentos WHERE squad_id = ?').get(id) as { count: number };
    
    if (recebimentos.count > 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Não é possível deletar squad com recebimentos associados' 
        },
        { status: 400 }
      );
    }

    const deleteStmt = db.prepare('DELETE FROM squads WHERE id = ?');
    deleteStmt.run(id);

    return NextResponse.json({
      success: true,
      message: 'Squad deletado com sucesso'
    });
  } catch (error: any) {
    console.error('Erro ao deletar squad:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erro ao deletar squad',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

