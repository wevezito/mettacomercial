import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { SquadCreate } from '@/lib/types/database';

export async function GET() {
  try {
    const squads = db.prepare('SELECT * FROM squads ORDER BY name').all();

    return NextResponse.json({
      success: true,
      data: squads
    });
  } catch (error: any) {
    console.error('Erro ao buscar squads:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erro ao buscar squads',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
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

    // Verificar se já existe squad com mesmo nome
    const existing = db.prepare('SELECT id FROM squads WHERE name = ?').get(body.name);
    if (existing) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Já existe um squad com este nome' 
        },
        { status: 400 }
      );
    }

    const insert = db.prepare('INSERT INTO squads (name, commercial_goal) VALUES (?, ?)');
    const result = insert.run(body.name, body.commercial_goal);

    const newSquad = db.prepare('SELECT * FROM squads WHERE id = ?').get(result.lastInsertRowid);

    return NextResponse.json({
      success: true,
      data: newSquad
    }, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao criar squad:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erro ao criar squad',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

