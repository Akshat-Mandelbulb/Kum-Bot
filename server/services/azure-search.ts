import {
  SearchClient,
  SearchIndexClient,
  AzureKeyCredential,
} from "@azure/search-documents";
import type { ScrapedFaq } from "@shared/schema";
import { generateEmbedding, generateEmbeddings } from "./embeddings";

const endpoint = process.env.AZURE_SEARCH_ENDPOINT!;
const apiKey = process.env.AZURE_SEARCH_API_KEY!;
const indexName = "kum-bot";

interface FaqDocument {
  id: string;
  question: string;
  answer: string;
  category: string;
  content: string;
  contentVector: number[];
}

interface SearchResult {
  question: string;
  answer: string;
  category: string;
  score: number;
}

let searchClient: SearchClient<FaqDocument> | null = null;
let indexClient: SearchIndexClient | null = null;

function getSearchClient(): SearchClient<FaqDocument> {
  if (!searchClient) {
    searchClient = new SearchClient<FaqDocument>(
      endpoint,
      indexName,
      new AzureKeyCredential(apiKey)
    );
  }
  return searchClient;
}

function getIndexClient(): SearchIndexClient {
  if (!indexClient) {
    indexClient = new SearchIndexClient(endpoint, new AzureKeyCredential(apiKey));
  }
  return indexClient;
}

export async function createIndex(): Promise<void> {
  const client = getIndexClient();

  const indexDefinition = {
    name: indexName,
    fields: [
      { name: "id", type: "Edm.String" as const, key: true, filterable: true },
      { name: "question", type: "Edm.String" as const, searchable: true, filterable: true },
      { name: "answer", type: "Edm.String" as const, searchable: true },
      { name: "category", type: "Edm.String" as const, searchable: true, filterable: true, facetable: true },
      { name: "content", type: "Edm.String" as const, searchable: true },
      {
        name: "contentVector",
        type: "Collection(Edm.Single)" as const,
        searchable: true,
        vectorSearchDimensions: 1536,
        vectorSearchProfileName: "vector-profile",
      },
    ],
    vectorSearch: {
      profiles: [
        {
          name: "vector-profile",
          algorithmConfigurationName: "vector-algorithm",
        },
      ],
      algorithms: [
        {
          name: "vector-algorithm",
          kind: "hnsw" as const,
          parameters: {
            m: 4,
            efConstruction: 400,
            efSearch: 500,
            metric: "cosine" as const,
          },
        },
      ],
    },
    semantic: {
      configurations: [
        {
          name: "semantic-config",
          prioritizedFields: {
            titleField: { fieldName: "question" },
            contentFields: [{ fieldName: "answer" }],
            keywordsFields: [{ fieldName: "category" }],
          },
        },
      ],
    },
  };

  try {
    await client.getIndex(indexName);
    console.log(`Index '${indexName}' already exists. Will update documents.`);
    return;
  } catch (error: any) {
    if (error.statusCode !== 404) {
      throw error;
    }
    console.log(`Index '${indexName}' not found. Creating new index...`);
  }

  try {
    await client.createIndex(indexDefinition);
    console.log(`Created index: ${indexName} with semantic search enabled`);
  } catch (error) {
    console.error("Error creating index:", error);
    throw error;
  }
}

export async function indexFaqs(faqs: ScrapedFaq[]): Promise<void> {
  const client = getSearchClient();

  console.log(`Generating embeddings for ${faqs.length} FAQs using Azure OpenAI...`);
  
  const documents: FaqDocument[] = [];
  
  for (let idx = 0; idx < faqs.length; idx++) {
    const faq = faqs[idx];
    const content = `Question: ${faq.question}\nAnswer: ${faq.answer}`;
    
    console.log(`Generating embedding ${idx + 1}/${faqs.length}...`);
    const embedding = await generateEmbedding(content);
    
    documents.push({
      id: `faq-${idx + 1}`,
      question: faq.question,
      answer: faq.answer,
      category: faq.category || "General",
      content: content,
      contentVector: embedding,
    });
  }

  console.log(`Uploading ${documents.length} documents to Azure AI Search...`);

  try {
    const result = await client.mergeOrUploadDocuments(documents);
    const succeeded = result.results.filter((r) => r.succeeded).length;
    console.log(`Successfully indexed ${succeeded}/${documents.length} documents in Azure AI Search`);
  } catch (error) {
    console.error("Error indexing documents:", error);
    throw error;
  }
}

export async function hybridSearch(query: string, topK: number = 5): Promise<SearchResult[]> {
  const client = getSearchClient();
  
  console.log(`Generating embedding for search query...`);
  const queryVector = await generateEmbedding(query);

  try {
    const searchResults = await client.search(query, {
      vectorSearchOptions: {
        queries: [
          {
            kind: "vector",
            vector: queryVector,
            fields: ["contentVector"],
            kNearestNeighborsCount: topK,
          },
        ],
      },
      top: topK,
      select: ["question", "answer", "category"],
    });

    const results: SearchResult[] = [];
    for await (const result of searchResults.results) {
      results.push({
        question: result.document.question,
        answer: result.document.answer,
        category: result.document.category,
        score: result.score || 0,
      });
    }

    console.log(`Found ${results.length} results from Azure AI Search (vector search)`);
    return results;
  } catch (error) {
    console.error("Error searching:", error);
    throw error;
  }
}

export async function checkIndexExists(): Promise<boolean> {
  try {
    const client = getIndexClient();
    await client.getIndex(indexName);
    return true;
  } catch (error: any) {
    if (error.statusCode === 404) {
      return false;
    }
    throw error;
  }
}

export async function getDocumentCount(): Promise<number> {
  try {
    const client = getSearchClient();
    const count = await client.getDocumentsCount();
    return count;
  } catch (error) {
    console.error("Error getting document count:", error);
    return 0;
  }
}
