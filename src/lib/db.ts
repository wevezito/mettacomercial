import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Caminho do banco de dados
const dbPath = path.join(process.cwd(), 'data', 'metta.db');

// Garantir que o diretório existe
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Criar conexão com o banco
const db = new Database(dbPath);

// Habilitar foreign keys
db.pragma('foreign_keys = ON');

// Criar tabelas se não existirem
function initializeDatabase() {
  // Tabela de Squads
  db.exec(`
    CREATE TABLE IF NOT EXISTS squads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      commercial_goal REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // Tabela de Recebimentos
  db.exec(`
    CREATE TABLE IF NOT EXISTS recebimentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_name TEXT NOT NULL,
      receipt_date TEXT NOT NULL,
      amount REAL NOT NULL,
      bank TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      installments INTEGER DEFAULT 1,
      payment_type TEXT NOT NULL,
      squad_id INTEGER,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (squad_id) REFERENCES squads(id) ON DELETE SET NULL
    )
  `);

  // Tabela de Configurações (Meta Ads Account ID)
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // Inserir squads padrão se não existirem
  const existingSquads = db.prepare('SELECT COUNT(*) as count FROM squads').get() as { count: number };
  if (existingSquads.count === 0) {
    const insertSquad = db.prepare('INSERT INTO squads (name, commercial_goal) VALUES (?, ?)');
    insertSquad.run('Equipe 1', 20000);
    insertSquad.run('Equipe 2', 20000);
    insertSquad.run('Equipe 3', 20000);
  }

  // Inserir configuração padrão do Meta Ads Account ID se não existir
  const existingSettings = db.prepare('SELECT COUNT(*) as count FROM settings WHERE key = ?').get('meta_ads_account_id') as { count: number };
  if (existingSettings.count === 0) {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('meta_ads_account_id', 'act_1379383149812170');
  }
}

// Inicializar banco na primeira importação
initializeDatabase();

export default db;

