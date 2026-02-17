import { useState, useCallback, useRef } from "react";

interface StreamingMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  thoughtProcess?: string;
  sources?: Array<{
    question: string;
    answer: string;
    relevanceScore: number;
  }>;
  isStreaming?: boolean;
}

interface StreamingState {
  phase: "idle" | "retrieving" | "thinking" | "generating" | "complete" | "error";
  thoughtProcess?: string;
  sources?: Array<{ question: string; answer: string; relevanceScore: number }>;
}

export function useStreamingChat(sessionId: string) {
  const [messages, setMessages] = useState<StreamingMessage[]>([]);
  const [streamingState, setStreamingState] = useState<StreamingState>({ phase: "idle" });
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(async (content: string) => {
    const userMessage: StreamingMessage = {
      id: `user_${Date.now()}`,
      role: "user",
      content,
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setSuggestedQuestions([]);
    setStreamingState({ phase: "retrieving" });

    const assistantId = `assistant_${Date.now()}`;
    let fullContent = "";
    let thoughtProcess = "";
    let sources: Array<{ question: string; answer: string; relevanceScore: number }> = [];

    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", isStreaming: true },
    ]);

    try {
      abortControllerRef.current = new AbortController();

      const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content, sessionId }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error("Failed to start chat stream");
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        
        // Process complete SSE messages (lines ending with double newline)
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || ""; // Keep incomplete part in buffer
        
        for (const part of parts) {
          if (!part.trim()) continue;
          
          const lines = part.split("\n");
          let eventType = "";
          let dataStr = "";
          
          for (const line of lines) {
            if (line.startsWith("event: ")) {
              eventType = line.slice(7).trim();
            } else if (line.startsWith("data: ")) {
              dataStr += line.slice(6);
            }
          }
          
          if (!eventType || !dataStr) continue;
          
          try {
            const data = JSON.parse(dataStr);
            
            switch (eventType) {
              case "retrieval_start":
                setStreamingState({ phase: "retrieving" });
                break;
              case "retrieval_complete":
                sources = data.sources || [];
                setStreamingState((prev) => ({ ...prev, sources }));
                break;
              case "thinking_start":
                setStreamingState((prev) => ({ ...prev, phase: "thinking" }));
                break;
              case "thinking_complete":
                thoughtProcess = data.thoughtProcess || "";
                setStreamingState((prev) => ({ 
                  ...prev, 
                  thoughtProcess,
                  phase: "generating" 
                }));
                break;
              case "generation_start":
                setStreamingState((prev) => ({ ...prev, phase: "generating" }));
                break;
              case "token":
                fullContent += data.content || "";
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantId
                      ? { ...msg, content: fullContent }
                      : msg
                  )
                );
                break;
              case "suggestions":
                setSuggestedQuestions(data.questions || []);
                break;
              case "complete":
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantId
                      ? { 
                          ...msg, 
                          content: fullContent,
                          thoughtProcess,
                          sources,
                          isStreaming: false 
                        }
                      : msg
                  )
                );
                setStreamingState({ phase: "complete" });
                break;
              case "error":
                console.error("Stream error:", data.message);
                throw new Error(data.message || "Stream error");
            }
          } catch (parseError) {
            console.warn("SSE parse error:", parseError, "Data:", dataStr);
          }
        }
      }

      // Final cleanup - ensure message is marked complete
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantId
            ? { ...msg, content: fullContent, thoughtProcess, sources, isStreaming: false }
            : msg
        )
      );
      setStreamingState({ phase: "idle" });

    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      
      console.error("Streaming error:", error);
      setStreamingState({ phase: "error" });
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantId
            ? {
                ...msg,
                content: "I apologize, but I encountered an error. Please try again.",
                isStreaming: false,
              }
            : msg
        )
      );
    }
  }, [sessionId]);

  const resetChat = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setMessages([]);
    setSuggestedQuestions([]);
    setStreamingState({ phase: "idle" });
  }, []);

  return {
    messages,
    sendMessage,
    resetChat,
    streamingState,
    suggestedQuestions,
    isStreaming: streamingState.phase !== "idle" && streamingState.phase !== "complete" && streamingState.phase !== "error",
  };
}
