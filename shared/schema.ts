import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  thoughtProcess: text("thought_process"),
  sources: jsonb("sources"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;

export const faqDocuments = pgTable("faq_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  category: text("category"),
  embedding: jsonb("embedding"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertFaqDocumentSchema = createInsertSchema(faqDocuments).omit({
  id: true,
  createdAt: true,
});

export type InsertFaqDocument = z.infer<typeof insertFaqDocumentSchema>;
export type FaqDocument = typeof faqDocuments.$inferSelect;

export const chatRequestSchema = z.object({
  message: z.string().min(1, "Message is required"),
  sessionId: z.string().min(1, "Session ID is required"),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export interface ChatResponse {
  id: string;
  role: "assistant";
  content: string;
  thoughtProcess?: string;
  sources?: Array<{
    question: string;
    answer: string;
    relevanceScore: number;
  }>;
  suggestedQuestions?: string[];
}

export interface ScrapedFaq {
  question: string;
  answer: string;
  category?: string;
}
