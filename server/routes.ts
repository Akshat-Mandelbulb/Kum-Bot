import type { Express, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { scrapeFaqs } from "./services/scraper";
import { createIndex, indexFaqs, checkIndexExists, getDocumentCount } from "./services/azure-search";
import { processQuery } from "./services/rag-agent";
import { processQueryWithStreaming } from "./services/streaming-rag-agent";
import { chatRequestSchema } from "@shared/schema";

let isInitializing = false;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.get("/api/list-indexes", async (req, res) => {
    try {
      const { SearchIndexClient, AzureKeyCredential } = await import("@azure/search-documents");
      const endpoint = process.env.AZURE_SEARCH_ENDPOINT!;
      const apiKey = process.env.AZURE_SEARCH_API_KEY!;
      
      const client = new SearchIndexClient(endpoint, new AzureKeyCredential(apiKey));
      const indexes = [];
      
      for await (const index of client.listIndexes()) {
        indexes.push(index.name);
      }
      
      res.json({ 
        indexes, 
        count: indexes.length,
        message: `Found ${indexes.length} indexes. Max allowed: 3` 
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/delete-index/:indexName", async (req, res) => {
    try {
      const { indexName } = req.params;
      const { SearchIndexClient, AzureKeyCredential } = await import("@azure/search-documents");
      const endpoint = process.env.AZURE_SEARCH_ENDPOINT!;
      const apiKey = process.env.AZURE_SEARCH_API_KEY!;
      
      const client = new SearchIndexClient(endpoint, new AzureKeyCredential(apiKey));
      await client.deleteIndex(indexName);
      
      res.json({ success: true, message: `Deleted index: ${indexName}` });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/index-status", async (req, res) => {
    try {
      const exists = await checkIndexExists();
      if (!exists) {
        return res.json({ ready: false, message: "Index not created. Click 'Initialize Data' to set up." });
      }
      
      const count = await getDocumentCount();
      res.json({ 
        ready: count > 0, 
        documentCount: count,
        message: count > 0 ? `Index ready with ${count} FAQ documents` : "Index empty. Click 'Initialize Data' to populate." 
      });
    } catch (error: any) {
      console.error("Error checking index status:", error);
      res.json({ ready: false, message: `Error checking status: ${error.message}` });
    }
  });

  app.post("/api/initialize", async (req, res) => {
    if (isInitializing) {
      return res.status(409).json({ error: "Initialization already in progress" });
    }

    isInitializing = true;

    try {
      console.log("========================================");
      console.log("STARTING KUM BOT INITIALIZATION");
      console.log("========================================");
      
      console.log("\n📥 Step 1: Scraping FAQs from Invest Karnataka portal...");
      const faqs = await scrapeFaqs();
      console.log(`✅ Successfully scraped ${faqs.length} FAQs\n`);

      console.log("🔧 Step 2: Creating Azure AI Search index 'kum-bot'...");
      console.log("   - Enabling vector search with HNSW algorithm");
      console.log("   - Enabling semantic search configuration");
      await createIndex();
      console.log("✅ Index created successfully\n");

      console.log("🧠 Step 3: Generating embeddings and indexing documents...");
      console.log("   - Using Azure OpenAI text-embedding-ada-002");
      await indexFaqs(faqs);
      console.log("✅ All documents indexed successfully\n");

      console.log("💾 Step 4: Storing FAQs in local storage...");
      await storage.clearFaqDocuments();
      for (const faq of faqs) {
        await storage.createFaqDocument({
          question: faq.question,
          answer: faq.answer,
          category: faq.category || null,
          embedding: null,
        });
      }
      console.log("✅ FAQs stored in database\n");

      console.log("========================================");
      console.log("✅ INITIALIZATION COMPLETE!");
      console.log(`   Total FAQs indexed: ${faqs.length}`);
      console.log("   Azure AI Search: Ready");
      console.log("   Semantic Search: Enabled");
      console.log("   Vector Search: Enabled");
      console.log("========================================\n");

      isInitializing = false;
      res.json({ 
        success: true, 
        message: "Initialization complete! KUM Bot is ready.",
        faqCount: faqs.length 
      });
    } catch (error: any) {
      isInitializing = false;
      console.error("❌ Initialization error:", error);
      res.status(500).json({ 
        error: "Initialization failed", 
        details: error.message || "Unknown error" 
      });
    }
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const validationResult = chatRequestSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Invalid request", 
          details: validationResult.error.flatten().fieldErrors 
        });
      }

      const { message, sessionId } = validationResult.data;

      console.log(`\n💬 New chat message from session ${sessionId.substring(0, 20)}...`);
      console.log(`   Query: "${message.substring(0, 50)}..."`);

      await storage.createChatMessage({
        sessionId,
        role: "user",
        content: message,
        thoughtProcess: null,
        sources: null,
      });

      console.log("🔍 Searching Azure AI Search for relevant FAQs...");
      const response = await processQuery(message, sessionId);
      console.log(`✅ Generated response with ${response.sources?.length || 0} sources`);

      await storage.createChatMessage({
        sessionId,
        role: "assistant",
        content: response.content,
        thoughtProcess: response.thoughtProcess || null,
        sources: response.sources || null,
      });

      res.json(response);
    } catch (error: any) {
      console.error("❌ Chat error:", error);
      res.status(500).json({ 
        error: "Failed to process chat message",
        details: error.message || "Unknown error"
      });
    }
  });

  app.get("/api/chat/:sessionId", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const messages = await storage.getChatMessagesBySession(sessionId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching chat history:", error);
      res.status(500).json({ error: "Failed to fetch chat history" });
    }
  });

  app.post("/api/chat/stream", async (req, res: Response) => {
    try {
      const validationResult = chatRequestSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({
          error: "Invalid request",
          details: validationResult.error.flatten().fieldErrors,
        });
      }

      const { message, sessionId } = validationResult.data;

      console.log(`\n💬 [Streaming] New chat from session ${sessionId.substring(0, 20)}...`);
      console.log(`   Query: "${message.substring(0, 50)}..."`);

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");

      await storage.createChatMessage({
        sessionId,
        role: "user",
        content: message,
        thoughtProcess: null,
        sources: null,
      });

      const sendEvent = (event: string, data: any) => {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      const result = await processQueryWithStreaming(message, sessionId, {
        onRetrievalStart: () => {
          sendEvent("retrieval_start", { status: "searching" });
        },
        onRetrievalComplete: (docs) => {
          sendEvent("retrieval_complete", { sources: docs.slice(0, 3) });
        },
        onThinkingStart: () => {
          sendEvent("thinking_start", { status: "reasoning" });
        },
        onThinkingComplete: (thought) => {
          sendEvent("thinking_complete", { thoughtProcess: thought });
        },
        onGenerationStart: () => {
          sendEvent("generation_start", { status: "generating" });
        },
        onToken: (token) => {
          sendEvent("token", { content: token });
        },
        onGenerationComplete: (fullResponse) => {
          sendEvent("generation_complete", { content: fullResponse });
        },
        onSuggestedQuestions: (questions) => {
          sendEvent("suggestions", { questions });
        },
        onComplete: () => {
          sendEvent("complete", { status: "done" });
        },
        onError: (error) => {
          sendEvent("error", { message: error.message });
        },
      });

      await storage.createChatMessage({
        sessionId,
        role: "assistant",
        content: result.content,
        thoughtProcess: result.thoughtProcess,
        sources: result.sources,
      });

      console.log(`✅ [Streaming] Response complete with ${result.sources.length} sources`);
      res.end();
    } catch (error: any) {
      console.error("❌ Streaming chat error:", error);
      if (!res.headersSent) {
        res.status(500).json({
          error: "Failed to process chat message",
          details: error.message,
        });
      } else {
        res.write(`event: error\ndata: ${JSON.stringify({ message: error.message })}\n\n`);
        res.end();
      }
    }
  });

  app.get("/api/sessions", async (req, res) => {
    try {
      if (storage.getAllSessions) {
        const sessions = await storage.getAllSessions();
        res.json(sessions);
      } else {
        res.json([]);
      }
    } catch (error) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({ error: "Failed to fetch sessions" });
    }
  });

  app.delete("/api/sessions/:sessionId", async (req, res) => {
    try {
      const { sessionId } = req.params;
      if (storage.deleteSession) {
        await storage.deleteSession(sessionId);
        res.json({ success: true });
      } else {
        res.status(501).json({ error: "Not implemented" });
      }
    } catch (error) {
      console.error("Error deleting session:", error);
      res.status(500).json({ error: "Failed to delete session" });
    }
  });

  return httpServer;
}
