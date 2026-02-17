import { 
  type User, 
  type InsertUser,
  type ChatMessage,
  type InsertChatMessage,
  type FaqDocument,
  type InsertFaqDocument,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getChatMessagesBySession(sessionId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  
  getFaqDocuments(): Promise<FaqDocument[]>;
  createFaqDocument(doc: InsertFaqDocument): Promise<FaqDocument>;
  clearFaqDocuments(): Promise<void>;
  
  getAllSessions?(): Promise<Array<{ id: string; title: string; createdAt: Date; messageCount: number }>>;
  updateSessionTitle?(sessionId: string, title: string): Promise<void>;
  deleteSession?(sessionId: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private chatMessages: Map<string, ChatMessage>;
  private faqDocuments: Map<string, FaqDocument>;

  constructor() {
    this.users = new Map();
    this.chatMessages = new Map();
    this.faqDocuments = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getChatMessagesBySession(sessionId: string): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter((msg) => msg.sessionId === sessionId)
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateA - dateB;
      });
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = {
      id,
      sessionId: insertMessage.sessionId,
      role: insertMessage.role,
      content: insertMessage.content,
      thoughtProcess: insertMessage.thoughtProcess ?? null,
      sources: insertMessage.sources ?? null,
      createdAt: new Date(),
    };
    this.chatMessages.set(id, message);
    return message;
  }

  async getFaqDocuments(): Promise<FaqDocument[]> {
    return Array.from(this.faqDocuments.values());
  }

  async createFaqDocument(insertDoc: InsertFaqDocument): Promise<FaqDocument> {
    const id = randomUUID();
    const doc: FaqDocument = {
      id,
      question: insertDoc.question,
      answer: insertDoc.answer,
      category: insertDoc.category ?? null,
      embedding: insertDoc.embedding ?? null,
      createdAt: new Date(),
    };
    this.faqDocuments.set(id, doc);
    return doc;
  }

  async clearFaqDocuments(): Promise<void> {
    this.faqDocuments.clear();
  }
}

import { SQLiteStorage } from "./sqlite-storage";

export const storage = new SQLiteStorage();
