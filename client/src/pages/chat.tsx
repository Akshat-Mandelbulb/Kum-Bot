import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChatMessage } from "@/components/chat-message";
import { ChatInput } from "@/components/chat-input";
import { WelcomeScreen } from "@/components/welcome-screen";
import { StreamingIndicator } from "@/components/streaming-indicator";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Building2, RotateCcw, Database, Sparkles } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useStreamingChat } from "@/hooks/use-streaming-chat";
import { motion, AnimatePresence } from "framer-motion";

function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export default function ChatPage() {
  const [sessionId] = useState(generateSessionId);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [indexStatus, setIndexStatus] = useState<"unknown" | "loading" | "ready" | "error">("unknown");
  const [isInitializing, setIsInitializing] = useState(false);

  const {
    messages,
    sendMessage,
    resetChat,
    streamingState,
    suggestedQuestions,
    isStreaming,
  } = useStreamingChat(sessionId);

  useEffect(() => {
    checkIndexStatus();
  }, []);

  const checkIndexStatus = async () => {
    setIndexStatus("loading");
    try {
      const response = await fetch("/api/index-status");
      const data = await response.json();
      setIndexStatus(data.ready ? "ready" : "error");
    } catch {
      setIndexStatus("error");
    }
  };

  const handleInitialize = async () => {
    setIsInitializing(true);
    try {
      const response = await apiRequest("POST", "/api/initialize", {});
      if (response.ok) {
        setIndexStatus("ready");
      }
    } catch {
      setIndexStatus("error");
    } finally {
      setIsInitializing(false);
    }
  };

  const handleSend = (message: string) => {
    sendMessage(message);
  };

  const handleReset = () => {
    resetChat();
  };

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages, isStreaming]);

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-background to-background/95">
      <header className="sticky top-0 z-50 flex items-center justify-between px-4 md:px-6 py-3 border-b bg-card/80 backdrop-blur-xl supports-[backdrop-filter]:bg-card/60 shadow-sm">
        <div className="flex items-center gap-3">
          <motion.div 
            className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-gradient-to-br from-primary via-primary to-orange-600 flex items-center justify-center shadow-lg shadow-primary/25"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Building2 className="w-5 h-5 md:w-6 md:h-6 text-primary-foreground" />
          </motion.div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-lg md:text-xl leading-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text">
                KUM Bot
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
                <Sparkles className="w-3 h-3" />
                AI Powered
              </span>
            </div>
            <p className="text-xs md:text-sm text-muted-foreground">Karnataka Investment Portal Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {indexStatus === "error" && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleInitialize}
              disabled={isInitializing}
              className="gap-2 hidden sm:flex"
              data-testid="button-initialize"
            >
              <Database className="w-4 h-4" />
              {isInitializing ? "Setting up..." : "Initialize"}
            </Button>
          )}
          <AnimatePresence>
            {messages.length > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleReset}
                  data-testid="button-reset-chat"
                  className="hover-elevate"
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
          <ThemeToggle />
        </div>
      </header>

      <ScrollArea className="flex-1" ref={scrollAreaRef}>
        <div className="max-w-4xl mx-auto px-4 md:px-6">
          <AnimatePresence mode="wait">
            {messages.length === 0 ? (
              <motion.div
                key="welcome"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <WelcomeScreen onQuestionClick={handleSend} />
              </motion.div>
            ) : (
              <motion.div
                key="messages"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-6 space-y-6"
              >
                {messages.map((message, index) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <ChatMessage 
                      message={message} 
                      isStreaming={message.isStreaming}
                    />
                  </motion.div>
                ))}
                {isStreaming && streamingState.phase !== "generating" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <StreamingIndicator phase={streamingState.phase} />
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </ScrollArea>

      <div className="sticky bottom-0 bg-gradient-to-t from-background via-background to-transparent pt-4 pb-4 md:pb-6">
        <div className="max-w-4xl mx-auto px-4 md:px-6">
          <ChatInput
            onSend={handleSend}
            isLoading={isStreaming}
            suggestedQuestions={messages.length > 0 && !isStreaming ? suggestedQuestions : undefined}
          />
          <p className="text-center text-xs text-muted-foreground mt-3 hidden md:block">
            KUM Bot provides information based on official Karnataka investment policies. Always verify with official sources.
          </p>
        </div>
      </div>
    </div>
  );
}
