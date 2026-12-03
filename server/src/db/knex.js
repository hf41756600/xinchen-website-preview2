import fs from 'node:fs';
import path from 'node:path';
import knex from 'knex';
import { config } from '../config.js';

let dbInstance = null;

export function getDb() {
  if (dbInstance) return dbInstance;

  if (config.db.client === 'mysql2' || config.db.client === 'mysql') {
    dbInstance = knex({
      client: 'mysql2',
      connection: {
        host: config.db.host,
        port: config.db.port,
        user: config.db.user,
        password: config.db.password,
        database: config.db.database,
        charset: 'utf8mb4',
        ...(config.db.ssl ? { ssl: { rejectUnauthorized: false } } : {})
      },
      pool: { min: 2, max: 10 }
    });
  } else {
    fs.mkdirSync(path.dirname(config.db.sqliteFilename), { recursive: true });
    dbInstance = knex({
      client: 'sqlite3',
      connection: { filename: config.db.sqliteFilename },
      useNullAsDefault: true,
      pool: {
        afterCreate(conn, done) {
          conn.run('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;', done);
        }
      }
    });
  }

  return dbInstance;
}

export async function closeDb() {
  if (dbInstance) {
    await dbInstance.destroy();
    dbInstance = null;
  }
}

export function isMysql() {
  return config.db.client === 'mysql2' || config.db.client === 'mysql';
}
