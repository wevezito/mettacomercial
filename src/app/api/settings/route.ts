import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get('key');

    if (key) {
      const setting = db.prepare('SELECT * FROM settings WHERE key = ?').get(key);
      return NextResponse.json({
        success: true,
        data: setting
      });
    }

    const settings = db.prepare('SELECT * FROM settings').all();
    return NextResponse.json({
      success: true,
      data: settings
    });
  } catch (error: any) {
    console.error('Erro ao buscar configurações:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erro ao buscar configurações',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { key, value } = body;

    if (!key || value === undefined) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Key e value são obrigatórios' 
        },
        { status: 400 }
      );
    }

    const upsert = db.prepare(`
      INSERT INTO settings (key, value, updated_at)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_at = datetime('now')
    `);

    upsert.run(key, value);

    const setting = db.prepare('SELECT * FROM settings WHERE key = ?').get(key);

    return NextResponse.json({
      success: true,
      data: setting
    });
  } catch (error: any) {
    console.error('Erro ao salvar configuração:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erro ao salvar configuração',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

