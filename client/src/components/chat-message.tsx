import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion, AnimatePresence } from "framer-motion";
import { User, ChevronDown, ChevronUp, Brain, BookOpen, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ChatMessageProps {
  message: {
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
  };
  isStreaming?: boolean;
}

export function ChatMessage({ message, isStreaming }: ChatMessageProps) {
  const [showThoughts, setShowThoughts] = useState(false);
  const [showSources, setShowSources] = useState(false);
  const isUser = message.role === "user";
  const streaming = isStreaming || message.isStreaming;

  return (
    <div
      className={`flex gap-4 ${isUser ? "flex-row-reverse" : ""}`}
      data-testid={`message-${message.role}-${message.id}`}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center shadow-md ${
          isUser
            ? "bg-gradient-to-br from-slate-600 to-slate-700"
            : "bg-gradient-to-br from-primary to-orange-600 shadow-primary/20"
        }`}
      >
        {isUser ? (
          <User className="w-4 h-4 text-white" />
        ) : (
          <Building2 className="w-5 h-5 text-white" />
        )}
      </motion.div>

      <div className={`flex-1 max-w-[85%] space-y-2 ${isUser ? "text-right" : ""}`}>
        <div
          className={`inline-block rounded-2xl px-4 py-3 ${
            isUser
              ? "bg-gradient-to-br from-slate-700 to-slate-800 text-white rounded-tr-md"
              : "bg-card border border-border/50 shadow-sm rounded-tl-md"
          }`}
        >
          <div className={`prose prose-sm max-w-none ${isUser ? "prose-invert text-white" : "dark:prose-invert"}`}>
            {message.content ? (
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
                components={{
                  p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
                  ul: ({ children }) => <ul className="my-2 ml-4 list-disc">{children}</ul>,
                  ol: ({ children }) => <ol className="my-2 ml-4 list-decimal">{children}</ol>,
                  li: ({ children }) => <li className="mb-1">{children}</li>,
                  h3: ({ children }) => <h3 className="text-base font-semibold mt-4 mb-2">{children}</h3>,
                  h4: ({ children }) => <h4 className="text-sm font-semibold mt-3 mb-1">{children}</h4>,
                  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                  a: ({ href, children }) => (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline hover:no-underline">
                      {children}
                    </a>
                  ),
                }}
              >
                {message.content}
              </ReactMarkdown>
            ) : streaming ? (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <motion.span
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  Generating response
                </motion.span>
                <motion.span
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}
                >
                  .
                </motion.span>
                <motion.span
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.5, repeat: Infinity, delay: 0.4 }}
                >
                  .
                </motion.span>
                <motion.span
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.5, repeat: Infinity, delay: 0.6 }}
                >
                  .
                </motion.span>
              </span>
            ) : null}
            
            {streaming && message.content && (
              <motion.span
                className="inline-block w-2 h-4 bg-primary ml-0.5"
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 0.8, repeat: Infinity }}
              />
            )}
          </div>
        </div>

        {!isUser && !streaming && (message.thoughtProcess || (message.sources && message.sources.length > 0)) && (
          <div className="flex flex-wrap gap-2">
            {message.thoughtProcess && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowThoughts(!showThoughts)}
                className="text-xs text-muted-foreground gap-1.5 h-7 px-2 hover-elevate"
                data-testid={`button-toggle-thoughts-${message.id}`}
              >
                <Brain className="w-3 h-3" />
                {showThoughts ? "Hide" : "View"} reasoning
                {showThoughts ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </Button>
            )}

            {message.sources && message.sources.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSources(!showSources)}
                className="text-xs text-muted-foreground gap-1.5 h-7 px-2 hover-elevate"
                data-testid={`button-toggle-sources-${message.id}`}
              >
                <BookOpen className="w-3 h-3" />
                {message.sources.length} source{message.sources.length > 1 ? "s" : ""}
                {showSources ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </Button>
            )}
          </div>
        )}

        <AnimatePresence>
          {showThoughts && message.thoughtProcess && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <Card className="p-3 bg-purple-500/5 border-purple-500/20 dark:bg-purple-500/10">
                <div className="flex items-center gap-2 mb-2">
                  <Brain className="w-4 h-4 text-purple-500" />
                  <span className="text-xs font-medium text-purple-600 dark:text-purple-400">
                    AI Reasoning
                  </span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {message.thoughtProcess}
                </p>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showSources && message.sources && message.sources.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="space-y-2">
                {message.sources.map((source, idx) => (
                  <Card
                    key={idx}
                    className="p-3 bg-muted/30 hover-elevate cursor-default"
                    data-testid={`source-card-${idx}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-tight">{source.question}</p>
                      <Badge 
                        variant="secondary" 
                        className={`text-xs shrink-0 ${
                          source.relevanceScore > 0.7 
                            ? "bg-green-500/10 text-green-600 dark:text-green-400"
                            : source.relevanceScore > 0.5
                            ? "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {Math.round(source.relevanceScore * 100)}%
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                      {source.answer}
                    </p>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
