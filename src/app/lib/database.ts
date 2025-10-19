import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Entry, Tag } from '@/app/types';

// Database connection
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'journal_kb',
  password: process.env.DB_PASSWORD || 'password',
  port: parseInt(process.env.DB_PORT || '5432'),
});

// Auth types
export interface User {
  id: string;
  username: string;
  password_hash: string;
  is_admin: boolean;
  created_at: Date;
}

export interface AuthSession {
  user_id: string;
  username: string;
  is_admin: boolean;
}

// Initialize database tables
export async function initDatabase() {
  const client = await pool.connect();
  try {
    // Create users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        is_admin BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create entries table
    await client.query(`
      CREATE TABLE IF NOT EXISTS entries (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        excerpt TEXT,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create tags table
    await client.query(`
      CREATE TABLE IF NOT EXISTS tags (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        color VARCHAR(7),
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(name, user_id)
      )
    `);

    // Create entry_tags junction table
    await client.query(`
      CREATE TABLE IF NOT EXISTS entry_tags (
        entry_id INTEGER REFERENCES entries(id) ON DELETE CASCADE,
        tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
        PRIMARY KEY (entry_id, tag_id)
      )
    `);

    // Create indexes for better performance
    await client.query(`CREATE INDEX IF NOT EXISTS idx_entries_user_id ON entries(user_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_entries_created_at ON entries(created_at)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_tags_user_id ON tags(user_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_entry_tags_entry_id ON entry_tags(entry_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_entry_tags_tag_id ON entry_tags(tag_id)`);

    // Create default admin user if it doesn't exist
    const adminExists = await client.query('SELECT id FROM users WHERE username = $1', ['admin']);
    if (adminExists.rows.length === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await client.query(
        'INSERT INTO users (username, password_hash, is_admin) VALUES ($1, $2, $3)',
        ['admin', hashedPassword, true]
      );
      console.log('Default admin user created (username: admin, password: admin123)');
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Authentication functions
export async function authenticateUser(username: string, password: string): Promise<AuthSession | null> {
  const client = await pool.connect();
  try {
    const result = await client.query('SELECT * FROM users WHERE username = $1', [username]);
    if (result.rows.length === 0) return null;

    const user = result.rows[0];
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) return null;

    return {
      user_id: user.id.toString(),
      username: user.username,
      is_admin: user.is_admin,
    };
  } catch (error) {
    console.error('Error authenticating user:', error);
    return null;
  } finally {
    client.release();
  }
}

export function generateJWT(session: AuthSession): string {
  return jwt.sign(session, process.env.JWT_SECRET || 'your-secret-key', { expiresIn: '7d' });
}

export function verifyJWT(token: string): AuthSession | null {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as AuthSession;
  } catch {
    return null;
  }
}

// Database operations
export const db = {
  // Entry operations
  async createEntry(userId: string, entryData: Omit<Entry, 'id' | 'created_at' | 'updated_at' | 'tags'>): Promise<Entry> {
    const client = await pool.connect();
    try {
      const result = await client.query(
        'INSERT INTO entries (title, content, excerpt, user_id) VALUES ($1, $2, $3, $4) RETURNING *',
        [entryData.title, entryData.content, entryData.excerpt, userId]
      );
      const entry = result.rows[0];
      return {
        id: entry.id.toString(),
        title: entry.title,
        content: entry.content,
        excerpt: entry.excerpt,
        tags: [],
        created_at: entry.created_at,
        updated_at: entry.updated_at,
      };
    } finally {
      client.release();
    }
  },

  async getEntries(userId: string): Promise<Entry[]> {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT e.*, 
               COALESCE(
                 json_agg(
                   json_build_object('id', t.id, 'name', t.name, 'color', t.color)
                   ORDER BY t.name
                 ) FILTER (WHERE t.id IS NOT NULL), 
                 '[]'
               ) as tags
        FROM entries e
        LEFT JOIN entry_tags et ON e.id = et.entry_id
        LEFT JOIN tags t ON et.tag_id = t.id
        WHERE e.user_id = $1
        GROUP BY e.id
        ORDER BY e.updated_at DESC
      `, [userId]);

      return result.rows.map(row => ({
        id: row.id.toString(),
        title: row.title,
        content: row.content,
        excerpt: row.excerpt,
        tags: row.tags,
        created_at: row.created_at,
        updated_at: row.updated_at,
      }));
    } finally {
      client.release();
    }
  },

  async updateEntry(userId: string, entryId: string, updates: Partial<Entry>): Promise<Entry | null> {
    const client = await pool.connect();
    try {
      const result = await client.query(
        'UPDATE entries SET title = $1, content = $2, excerpt = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4 AND user_id = $5 RETURNING *',
        [updates.title, updates.content, updates.excerpt, entryId, userId]
      );
      
      if (result.rows.length === 0) return null;
      
      const entry = result.rows[0];
      return {
        id: entry.id.toString(),
        title: entry.title,
        content: entry.content,
        excerpt: entry.excerpt,
        tags: [],
        created_at: entry.created_at,
        updated_at: entry.updated_at,
      };
    } finally {
      client.release();
    }
  },

  async deleteEntry(userId: string, entryId: string): Promise<boolean> {
    const client = await pool.connect();
    try {
      const result = await client.query('DELETE FROM entries WHERE id = $1 AND user_id = $2', [entryId, userId]);
      return result.rowCount > 0;
    } finally {
      client.release();
    }
  },

  // Tag operations
  async createTag(userId: string, name: string, color?: string): Promise<Tag> {
    const client = await pool.connect();
    try {
      const result = await client.query(
        'INSERT INTO tags (name, color, user_id) VALUES ($1, $2, $3) ON CONFLICT (name, user_id) DO UPDATE SET color = $2 RETURNING *',
        [name, color || `#${Math.floor(Math.random()*16777215).toString(16)}`, userId]
      );
      const tag = result.rows[0];
      return {
        id: tag.id.toString(),
        name: tag.name,
        color: tag.color,
        entry_count: 0,
      };
    } finally {
      client.release();
    }
  },

  async getTags(userId: string): Promise<Tag[]> {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT t.*, COUNT(et.entry_id) as entry_count
        FROM tags t
        LEFT JOIN entry_tags et ON t.id = et.tag_id
        WHERE t.user_id = $1
        GROUP BY t.id
        ORDER BY t.name
      `, [userId]);

      return result.rows.map(row => ({
        id: row.id.toString(),
        name: row.name,
        color: row.color,
        entry_count: parseInt(row.entry_count) || 0,
      }));
    } finally {
      client.release();
    }
  },

  async setEntryTags(entryId: string, tagIds: string[]): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      // Remove existing tags
      await client.query('DELETE FROM entry_tags WHERE entry_id = $1', [entryId]);
      
      // Add new tags
      for (const tagId of tagIds) {
        await client.query('INSERT INTO entry_tags (entry_id, tag_id) VALUES ($1, $2)', [entryId, tagId]);
      }
      
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  async searchEntries(userId: string, query: string): Promise<Entry[]> {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT DISTINCT e.*,
               COALESCE(
                 json_agg(
                   json_build_object('id', t.id, 'name', t.name, 'color', t.color)
                   ORDER BY t.name
                 ) FILTER (WHERE t.id IS NOT NULL), 
                 '[]'
               ) as tags
        FROM entries e
        LEFT JOIN entry_tags et ON e.id = et.entry_id
        LEFT JOIN tags t ON et.tag_id = t.id
        WHERE e.user_id = $1
          AND (
            e.title ILIKE $2 
            OR e.content ILIKE $2 
            OR t.name ILIKE $2
          )
        GROUP BY e.id
        ORDER BY e.updated_at DESC
      `, [userId, `%${query}%`]);

      return result.rows.map(row => ({
        id: row.id.toString(),
        title: row.title,
        content: row.content,
        excerpt: row.excerpt,
        tags: row.tags,
        created_at: row.created_at,
        updated_at: row.updated_at,
      }));
    } finally {
      client.release();
    }
  },
};

export default pool;