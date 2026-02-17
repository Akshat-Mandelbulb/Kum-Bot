import Database from "better-sqlite3";
import { randomUUID } from "crypto";
import type {
  User,
  InsertUser,
  ChatMessage,
  InsertChatMessage,
  FaqDocument,
  InsertFaqDocument,
} from "@shared/schema";
import type { IStorage } from "./storage";

const DB_PATH = "./data/kum-bot.db";

export class SQLiteStorage implements IStorage {
  private db: Database.Database;

  constructor() {
    this.db = new Database(DB_PATH);
    this.db.pragma("journal_mode = WAL");
    this.initializeTables();
  }

  private initializeTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS chat_messages (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        thought_process TEXT,
        sources TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_chat_messages_session 
        ON chat_messages(session_id);

      CREATE TABLE IF NOT EXISTS faq_documents (
        id TEXT PRIMARY KEY,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        category TEXT,
        embedding TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS chat_sessions (
        id TEXT PRIMARY KEY,
        title TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );
    `);
  }

  async getUser(id: string): Promise<User | undefined> {
    const stmt = this.db.prepare("SELECT * FROM users WHERE id = ?");
    const row = stmt.get(id) as any;
    return row ? { id: row.id, username: row.username, password: row.password } : undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const stmt = this.db.prepare("SELECT * FROM users WHERE username = ?");
    const row = stmt.get(username) as any;
    return row ? { id: row.id, username: row.username, password: row.password } : undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const id = randomUUID();
    const stmt = this.db.prepare("INSERT INTO users (id, username, password) VALUES (?, ?, ?)");
    stmt.run(id, user.username, user.password);
    return { id, ...user };
  }

  async getChatMessagesBySession(sessionId: string): Promise<ChatMessage[]> {
    const stmt = this.db.prepare(`
      SELECT * FROM chat_messages 
      WHERE session_id = ? 
      ORDER BY created_at ASC
    `);
    const rows = stmt.all(sessionId) as any[];
    
    return rows.map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      role: row.role,
      content: row.content,
      thoughtProcess: row.thought_process,
      sources: row.sources ? JSON.parse(row.sources) : null,
      createdAt: new Date(row.created_at),
    }));
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const createdAt = new Date();
    
    const stmt = this.db.prepare(`
      INSERT INTO chat_messages (id, session_id, role, content, thought_process, sources, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      message.sessionId,
      message.role,
      message.content,
      message.thoughtProcess || null,
      message.sources ? JSON.stringify(message.sources) : null,
      createdAt.toISOString()
    );

    await this.updateSessionTimestamp(message.sessionId);

    return {
      id,
      sessionId: message.sessionId,
      role: message.role,
      content: message.content,
      thoughtProcess: message.thoughtProcess ?? null,
      sources: message.sources ?? null,
      createdAt,
    };
  }

  private async updateSessionTimestamp(sessionId: string) {
    const checkStmt = this.db.prepare("SELECT id FROM chat_sessions WHERE id = ?");
    const exists = checkStmt.get(sessionId);
    
    if (exists) {
      const updateStmt = this.db.prepare(`
        UPDATE chat_sessions SET updated_at = datetime('now') WHERE id = ?
      `);
      updateStmt.run(sessionId);
    } else {
      const insertStmt = this.db.prepare(`
        INSERT INTO chat_sessions (id, title, created_at, updated_at) 
        VALUES (?, 'New Conversation', datetime('now'), datetime('now'))
      `);
      insertStmt.run(sessionId);
    }
  }

  async getFaqDocuments(): Promise<FaqDocument[]> {
    const stmt = this.db.prepare("SELECT * FROM faq_documents ORDER BY created_at ASC");
    const rows = stmt.all() as any[];
    
    return rows.map((row) => ({
      id: row.id,
      question: row.question,
      answer: row.answer,
      category: row.category,
      embedding: row.embedding ? JSON.parse(row.embedding) : null,
      createdAt: new Date(row.created_at),
    }));
  }

  async createFaqDocument(doc: InsertFaqDocument): Promise<FaqDocument> {
    const id = randomUUID();
    const createdAt = new Date();
    
    const stmt = this.db.prepare(`
      INSERT INTO faq_documents (id, question, answer, category, embedding, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      doc.question,
      doc.answer,
      doc.category || null,
      doc.embedding ? JSON.stringify(doc.embedding) : null,
      createdAt.toISOString()
    );

    return {
      id,
      question: doc.question,
      answer: doc.answer,
      category: doc.category ?? null,
      embedding: doc.embedding ?? null,
      createdAt,
    };
  }

  async clearFaqDocuments(): Promise<void> {
    const stmt = this.db.prepare("DELETE FROM faq_documents");
    stmt.run();
  }

  async getAllSessions(): Promise<Array<{ id: string; title: string; createdAt: Date; messageCount: number }>> {
    const stmt = this.db.prepare(`
      SELECT 
        s.id, 
        s.title, 
        s.created_at,
        COUNT(m.id) as message_count
      FROM chat_sessions s
      LEFT JOIN chat_messages m ON s.id = m.session_id
      GROUP BY s.id
      ORDER BY s.updated_at DESC
    `);
    
    const rows = stmt.all() as any[];
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      createdAt: new Date(row.created_at),
      messageCount: row.message_count,
    }));
  }

  async updateSessionTitle(sessionId: string, title: string): Promise<void> {
    const stmt = this.db.prepare("UPDATE chat_sessions SET title = ? WHERE id = ?");
    stmt.run(title, sessionId);
  }

  async deleteSession(sessionId: string): Promise<void> {
    const deleteMessages = this.db.prepare("DELETE FROM chat_messages WHERE session_id = ?");
    const deleteSession = this.db.prepare("DELETE FROM chat_sessions WHERE id = ?");
    
    deleteMessages.run(sessionId);
    deleteSession.run(sessionId);
  }
}
