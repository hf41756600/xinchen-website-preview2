import { fileURLToPath } from 'node:url';
import { getDb, closeDb, isMysql } from './knex.js';

function longText(table, name) {
  return isMysql() ? table.specificType(name, 'LONGTEXT') : table.text(name);
}

export async function runMigrations() {
  const db = getDb();

  if (!(await db.schema.hasTable('admin_users'))) {
    await db.schema.createTable('admin_users', t => {
      t.increments('id').primary();
      t.string('username', 64).notNullable().unique();
      t.string('password_hash', 255).notNullable();
      t.string('role', 32).notNullable().defaultTo('admin');
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('updated_at').defaultTo(db.fn.now());
    });
  }

  if (!(await db.schema.hasTable('site_settings'))) {
    await db.schema.createTable('site_settings', t => {
      t.string('key', 64).primary();
      t.text('value').notNullable();
      t.timestamp('updated_at').defaultTo(db.fn.now());
    });
  }

  if (!(await db.schema.hasTable('research_papers'))) {
    await db.schema.createTable('research_papers', t => {
      t.string('id', 64).primary();
      t.string('publish_month', 16).notNullable().index();
      t.string('venue', 160).notNullable().defaultTo('');
      t.string('topic', 64).notNullable().defaultTo('foundation').index();
      t.text('authors').notNullable();
      t.string('title', 500).notNullable();
      t.text('abstract').notNullable();
      longText(t, 'content_html_zh');
      longText(t, 'content_html_en');
      t.string('paper_url', 500).notNullable().defaultTo('');
      t.string('code_url', 500).notNullable().defaultTo('');
      t.string('demo_url', 500).notNullable().defaultTo('');
      t.string('cover_image', 500).notNullable().defaultTo('');
      t.text('figures_json');
      t.text('bibtex');
      t.boolean('is_home_featured').notNullable().defaultTo(false).index();
      t.integer('sort_order').notNullable().defaultTo(0);
      t.string('status', 24).notNullable().defaultTo('published').index();
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('updated_at').defaultTo(db.fn.now());
      t.timestamp('deleted_at').nullable().index();
    });
  }

  if (!(await db.schema.hasTable('news'))) {
    await db.schema.createTable('news', t => {
      t.string('id', 64).primary();
      t.string('cover_url', 500).notNullable().defaultTo('');
      t.string('category', 32).notNullable().defaultTo('company').index();
      t.string('category_label', 64).notNullable().defaultTo('');
      t.string('publish_date', 16).notNullable().index();
      t.string('author', 120).notNullable().defaultTo('西湖心辰');
      t.boolean('is_pinned').notNullable().defaultTo(false).index();
      t.integer('pin_order').nullable();
      t.boolean('is_home_featured').notNullable().defaultTo(false).index();
      t.string('title_zh', 500).notNullable();
      t.string('title_en', 500).notNullable().defaultTo('');
      t.text('summary_zh');
      t.text('summary_en');
      longText(t, 'content_html_zh');
      longText(t, 'content_html_en');
      t.string('status', 24).notNullable().defaultTo('published').index();
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('updated_at').defaultTo(db.fn.now());
      t.timestamp('deleted_at').nullable().index();
    });
  }

  if (!(await db.schema.hasTable('career_jobs'))) {
    await db.schema.createTable('career_jobs', t => {
      t.string('id', 64).primary();
      t.string('job_code', 32).notNullable().defaultTo('');
      t.string('title', 255).notNullable();
      t.string('category', 64).notNullable().defaultTo('工程研发').index();
      t.string('department', 120).notNullable().defaultTo('');
      t.string('city', 64).notNullable().defaultTo('杭州市');
      t.string('receive_email', 500).notNullable().defaultTo('');
      t.string('salary_range', 64).notNullable().defaultTo('');
      t.text('tags_json');
      t.text('summary');
      t.text('responsibilities_json').notNullable();
      t.text('requirements_json').notNullable();
      t.text('bonus_json');
      t.text('note');
      t.integer('sort_order').notNullable().defaultTo(0);
      t.string('status', 24).notNullable().defaultTo('published').index();
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('updated_at').defaultTo(db.fn.now());
      t.timestamp('deleted_at').nullable().index();
    });
  }

  if (!(await db.schema.hasTable('api_users'))) {
    await db.schema.createTable('api_users', t => {
      t.increments('id').primary();
      t.string('phone', 32).nullable().unique();
      t.string('email', 190).nullable().unique();
      t.string('name', 120).notNullable().defaultTo('');
      t.string('enterprise', 255).notNullable().defaultTo('');
      t.text('reason');
      t.string('tier', 32).notNullable().defaultTo('free_trial').index();
      t.string('status', 24).notNullable().defaultTo('none').index();
      t.bigInteger('token_quota').notNullable().defaultTo(0);
      t.bigInteger('token_used').notNullable().defaultTo(0);
      t.integer('rpm_limit').notNullable().defaultTo(20);
      t.integer('tpm_limit').notNullable().defaultTo(60000);
      t.timestamp('policy_accepted_at').nullable();
      t.timestamp('applied_at').nullable();
      t.timestamp('approved_at').nullable();
      t.string('approved_by', 64).notNullable().defaultTo('');
      t.string('admin_note', 500).notNullable().defaultTo('');
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('updated_at').defaultTo(db.fn.now());
    });
  }

  if (!(await db.schema.hasTable('api_keys'))) {
    await db.schema.createTable('api_keys', t => {
      t.increments('id').primary();
      t.integer('user_id').unsigned().notNullable().index();
      t.string('key_prefix', 32).notNullable();
      t.string('key_hash', 64).notNullable().unique();
      t.string('key_cipher', 255).notNullable().defaultTo('');
      t.string('status', 24).notNullable().defaultTo('active').index();
      t.timestamp('last_used_at').nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('revoked_at').nullable();
    });
  }

  if (!(await db.schema.hasTable('api_usage_logs'))) {
    await db.schema.createTable('api_usage_logs', t => {
      t.increments('id').primary();
      t.integer('user_id').unsigned().notNullable().index();
      t.integer('key_id').unsigned().notNullable().index();
      t.string('request_id', 128).nullable().unique();
      t.string('model', 120).notNullable().defaultTo('westlake');
      t.integer('prompt_tokens').notNullable().defaultTo(0);
      t.integer('completion_tokens').notNullable().defaultTo(0);
      t.integer('total_tokens').notNullable().defaultTo(0);
      t.timestamp('created_at').defaultTo(db.fn.now()).index();
    });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  runMigrations()
    .then(() => {
      console.log('[migrate] Database schema is up to date.');
      return closeDb();
    })
    .catch(err => {
      console.error('[migrate] Failed:', err);
      process.exit(1);
    });
}
