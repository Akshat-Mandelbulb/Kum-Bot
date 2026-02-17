import axios from "axios";
import { hybridSearch } from "./azure-search";
import { randomUUID } from "crypto";

const AZURE_OPENAI_ENDPOINT = process.env.AZURE_OPENAI_ENDPOINT!;
const AZURE_OPENAI_API_KEY = process.env.AZURE_OPENAI_API_KEY!;
const CHAT_DEPLOYMENT = process.env.AZURE_OPENAI_CHAT_DEPLOYMENT || "gpt-4o";

export interface RetrievedDoc {
  question: string;
  answer: string;
  relevanceScore: number;
}

export interface StreamCallbacks {
  onThinkingStart?: () => void;
  onThinkingComplete?: (thought: string) => void;
  onRetrievalStart?: () => void;
  onRetrievalComplete?: (docs: RetrievedDoc[]) => void;
  onGenerationStart?: () => void;
  onToken?: (token: string) => void;
  onGenerationComplete?: (fullResponse: string) => void;
  onSuggestedQuestions?: (questions: string[]) => void;
  onComplete?: () => void;
  onError?: (error: Error) => void;
}

async function azureOpenAIChat(
  messages: Array<{ role: string; content: string }>,
  maxTokens: number = 1000,
  temperature: number = 0.7
): Promise<string> {
  const url = `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${CHAT_DEPLOYMENT}/chat/completions?api-version=2025-01-01-preview`;

  const response = await axios.post(
    url,
    { messages, max_tokens: maxTokens, temperature },
    { headers: { "Content-Type": "application/json", "api-key": AZURE_OPENAI_API_KEY } }
  );

  return response.data.choices[0].message.content || "";
}

async function* azureOpenAIChatStream(
  messages: Array<{ role: string; content: string }>,
  maxTokens: number = 1000,
  temperature: number = 0.7
): AsyncGenerator<string, void, unknown> {
  const url = `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${CHAT_DEPLOYMENT}/chat/completions?api-version=2025-01-01-preview`;

  const response = await axios.post(
    url,
    { messages, max_tokens: maxTokens, temperature, stream: true },
    {
      headers: { "Content-Type": "application/json", "api-key": AZURE_OPENAI_API_KEY },
      responseType: "stream",
    }
  );

  let buffer = "";

  for await (const chunk of response.data) {
    buffer += chunk.toString();
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("data: ")) {
        const data = trimmed.slice(6);
        if (data === "[DONE]") return;
        
        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) {
            yield content;
          }
        } catch {
        }
      }
    }
  }
}

async function retrieveContext(query: string): Promise<RetrievedDoc[]> {
  const searchResults = await hybridSearch(query, 5);
  return searchResults.map((result) => ({
    question: result.question,
    answer: result.answer,
    relevanceScore: result.score,
  }));
}

async function reasonAboutQuery(query: string, docs: RetrievedDoc[]): Promise<string> {
  const docSummary = docs
    .map((d, i) => `[${i + 1}] Q: ${d.question} (Score: ${(d.relevanceScore * 100).toFixed(1)}%)`)
    .join("\n");

  const reasoningPrompt = `You are an intelligent assistant analyzing a user query about investing in Karnataka, India.

User Query: "${query}"

Retrieved Documents:
${docSummary}

Analyze:
1. Does the retrieved information fully answer the user's question?
2. Are there any gaps in the information?
3. How should the response be structured for clarity?

Provide a brief reasoning (2-3 sentences) about how to best answer this query using the retrieved information.`;

  try {
    return await azureOpenAIChat([{ role: "user", content: reasoningPrompt }], 200, 0.3);
  } catch (error) {
    console.error("Error in reasoning step:", error);
    return "Processing query with available information.";
  }
}

async function generateFollowUpQuestions(query: string, response: string): Promise<string[]> {
  const prompt = `Based on this conversation about investing in Karnataka:

User asked: "${query}"
Assistant responded about: ${response.substring(0, 200)}...

Generate 3 natural follow-up questions the user might want to ask next. Questions should be:
- Relevant to the topic
- Specific and actionable
- Different from what was already discussed

Return only the questions, one per line, without numbering.`;

  try {
    const text = await azureOpenAIChat([{ role: "user", content: prompt }], 150, 0.8);
    const questions = text
      .split("\n")
      .map((q) => q.trim())
      .filter((q) => q.length > 10 && q.endsWith("?"))
      .slice(0, 3);

    return questions.length > 0 ? questions : getDefaultFollowUps();
  } catch {
    return getDefaultFollowUps();
  }
}

function getDefaultFollowUps(): string[] {
  return [
    "What incentives are available for MSMEs?",
    "How do I track my application status?",
    "What are the priority sectors in Karnataka?",
  ];
}

export async function processQueryWithStreaming(
  query: string,
  sessionId: string,
  callbacks: StreamCallbacks
): Promise<{
  id: string;
  content: string;
  thoughtProcess: string;
  sources: RetrievedDoc[];
  suggestedQuestions: string[];
}> {
  const id = randomUUID();
  let fullResponse = "";
  let thoughtProcess = "";
  let sources: RetrievedDoc[] = [];
  let suggestedQuestions: string[] = [];

  try {
    callbacks.onRetrievalStart?.();
    sources = await retrieveContext(query);
    callbacks.onRetrievalComplete?.(sources);

    callbacks.onThinkingStart?.();
    thoughtProcess = await reasonAboutQuery(query, sources);
    callbacks.onThinkingComplete?.(thoughtProcess);

    const context = sources
      .map((d) => `Question: ${d.question}\nAnswer: ${d.answer}`)
      .join("\n\n---\n\n");

    const systemPrompt = `You are KUM Bot, an intelligent assistant for the Karnataka Government Investment Portal. You help investors understand policies, incentives, eligibility criteria, and procedures for investing in Karnataka, India.

Guidelines:
- Provide accurate, helpful information based on the context provided
- Be professional yet friendly and approachable
- Use clear, concise language
- Structure responses with bullet points or numbered lists when appropriate
- If information is incomplete, acknowledge limitations honestly
- Always encourage users to visit the official portal for the latest updates
- Format monetary values in Indian Rupees (Rs. or ₹)
- Use markdown formatting for better readability

Your reasoning for this response: ${thoughtProcess}`;

    const userPrompt = `Based on the following FAQ information, please answer the user's question.

CONTEXT:
${context}

USER QUESTION: ${query}

Please provide a comprehensive, well-structured answer. If the context doesn't fully answer the question, provide what you can and mention that additional information may be available on the official portal.`;

    callbacks.onGenerationStart?.();

    const stream = azureOpenAIChatStream(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      1000,
      0.7
    );

    for await (const token of stream) {
      fullResponse += token;
      callbacks.onToken?.(token);
    }

    callbacks.onGenerationComplete?.(fullResponse);

    suggestedQuestions = await generateFollowUpQuestions(query, fullResponse);
    callbacks.onSuggestedQuestions?.(suggestedQuestions);

    callbacks.onComplete?.();

    return {
      id,
      content: fullResponse,
      thoughtProcess,
      sources: sources.filter((d) => d.relevanceScore > 0.3),
      suggestedQuestions,
    };
  } catch (error) {
    callbacks.onError?.(error as Error);
    throw error;
  }
}

export { processQuery } from "./rag-agent";
