import axios from "axios";

const AZURE_OPENAI_ENDPOINT = process.env.AZURE_OPENAI_ENDPOINT!;
const AZURE_OPENAI_API_KEY = process.env.AZURE_OPENAI_API_KEY!;
const EMBEDDING_DEPLOYMENT = process.env.AZURE_OPENAI_EMBEDDING_DEPLOYMENT || "text-embedding-ada-002";

export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const url = `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${EMBEDDING_DEPLOYMENT}/embeddings?api-version=2023-05-15`;
    
    const response = await axios.post(
      url,
      {
        input: text,
      },
      {
        headers: {
          "Content-Type": "application/json",
          "api-key": AZURE_OPENAI_API_KEY,
        },
      }
    );

    return response.data.data[0].embedding;
  } catch (error: any) {
    console.error("Error generating embedding:", error.response?.data || error.message);
    throw new Error("Failed to generate embedding");
  }
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  try {
    const url = `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${EMBEDDING_DEPLOYMENT}/embeddings?api-version=2023-05-15`;
    
    const embeddings: number[][] = [];
    
    for (const text of texts) {
      const response = await axios.post(
        url,
        {
          input: text,
        },
        {
          headers: {
            "Content-Type": "application/json",
            "api-key": AZURE_OPENAI_API_KEY,
          },
        }
      );
      embeddings.push(response.data.data[0].embedding);
    }

    return embeddings;
  } catch (error: any) {
    console.error("Error generating embeddings:", error.response?.data || error.message);
    throw new Error("Failed to generate embeddings");
  }
}
