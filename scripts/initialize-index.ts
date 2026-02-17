/**
 * KUM Bot - Initialization Script
 * 
 * This script:
 * 1. Scrapes FAQs from Invest Karnataka portal using Firecrawl API
 * 2. Creates Azure AI Search index with semantic and vector search
 * 3. Generates embeddings using Azure OpenAI text-embedding-ada-002
 * 4. Indexes all documents in Azure AI Search
 * 
 * Run with: npx tsx scripts/initialize-index.ts
 */

import { scrapeFaqs } from "../server/services/scraper";
import { createIndex, indexFaqs, checkIndexExists, getDocumentCount } from "../server/services/azure-search";

async function main() {
  console.log("========================================");
  console.log("KUM BOT - INDEX INITIALIZATION SCRIPT");
  console.log("========================================\n");

  console.log("Environment Check:");
  console.log(`  AZURE_SEARCH_ENDPOINT: ${process.env.AZURE_SEARCH_ENDPOINT ? "✅ Set" : "❌ Missing"}`);
  console.log(`  AZURE_SEARCH_API_KEY: ${process.env.AZURE_SEARCH_API_KEY ? "✅ Set" : "❌ Missing"}`);
  console.log(`  AZURE_OPENAI_ENDPOINT: ${process.env.AZURE_OPENAI_ENDPOINT ? "✅ Set" : "❌ Missing"}`);
  console.log(`  AZURE_OPENAI_API_KEY: ${process.env.AZURE_OPENAI_API_KEY ? "✅ Set" : "❌ Missing"}`);
  console.log(`  FIRECRAWL_API_KEY: ${process.env.FIRECRAWL_API_KEY ? "✅ Set" : "⚠️ Missing (will use default FAQs)"}`);
  console.log("");

  if (!process.env.AZURE_SEARCH_ENDPOINT || !process.env.AZURE_SEARCH_API_KEY) {
    console.error("❌ Azure Search credentials are required!");
    process.exit(1);
  }

  if (!process.env.AZURE_OPENAI_ENDPOINT || !process.env.AZURE_OPENAI_API_KEY) {
    console.error("❌ Azure OpenAI credentials are required!");
    process.exit(1);
  }

  try {
    console.log("📥 Step 1: Scraping FAQs from Invest Karnataka portal...");
    const faqs = await scrapeFaqs();
    console.log(`   ✅ Scraped ${faqs.length} FAQs\n`);

    console.log("📋 FAQs by category:");
    const categories: Record<string, number> = {};
    faqs.forEach(faq => {
      const cat = faq.category || "General";
      categories[cat] = (categories[cat] || 0) + 1;
    });
    Object.entries(categories).forEach(([cat, count]) => {
      console.log(`   - ${cat}: ${count} FAQs`);
    });
    console.log("");

    console.log("🔧 Step 2: Creating Azure AI Search index 'kum-bot'...");
    await createIndex();
    console.log("   ✅ Index created with:");
    console.log("      - Vector search (HNSW algorithm, 1536 dimensions)");
    console.log("      - Semantic search configuration");
    console.log("      - Question as title field");
    console.log("      - Answer as content field\n");

    console.log("🧠 Step 3: Generating embeddings and indexing documents...");
    console.log("   Using Azure OpenAI text-embedding-ada-002");
    await indexFaqs(faqs);
    console.log("   ✅ All documents indexed\n");

    console.log("✅ Verifying index...");
    const exists = await checkIndexExists();
    const count = await getDocumentCount();
    console.log(`   Index exists: ${exists}`);
    console.log(`   Document count: ${count}\n`);

    console.log("========================================");
    console.log("✅ INITIALIZATION COMPLETE!");
    console.log("========================================");
    console.log("\nYour KUM Bot is now ready to answer questions about");
    console.log("investing in Karnataka. Start the application with:");
    console.log("\n  npm run dev\n");

  } catch (error: any) {
    console.error("\n❌ Initialization failed:", error.message);
    process.exit(1);
  }
}

main();
