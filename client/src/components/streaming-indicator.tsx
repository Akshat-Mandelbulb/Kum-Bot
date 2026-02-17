import { motion } from "framer-motion";
import { Search, Brain, Sparkles, Loader2 } from "lucide-react";
import { Building2 } from "lucide-react";

interface StreamingIndicatorProps {
  phase: "idle" | "retrieving" | "thinking" | "generating" | "complete" | "error";
}

const phaseConfig = {
  idle: { icon: Loader2, text: "Getting ready...", color: "text-muted-foreground" },
  retrieving: { icon: Search, text: "Searching knowledge base...", color: "text-blue-500" },
  thinking: { icon: Brain, text: "Analyzing and reasoning...", color: "text-purple-500" },
  generating: { icon: Sparkles, text: "Composing response...", color: "text-primary" },
  complete: { icon: Sparkles, text: "Done", color: "text-green-500" },
  error: { icon: Loader2, text: "Something went wrong", color: "text-destructive" },
};

export function StreamingIndicator({ phase }: StreamingIndicatorProps) {
  const config = phaseConfig[phase];
  const Icon = config.icon;

  return (
    <div className="flex gap-4 items-start">
      <motion.div 
        className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center shadow-lg shadow-primary/20"
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        <Building2 className="w-5 h-5 text-primary-foreground" />
      </motion.div>
      
      <motion.div 
        className="flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/50 border border-border/50"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <motion.div
          animate={{ rotate: phase === "retrieving" || phase === "thinking" ? 360 : 0 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <Icon className={`w-4 h-4 ${config.color}`} />
        </motion.div>
        
        <span className="text-sm text-muted-foreground font-medium">
          {config.text}
        </span>
        
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className={`w-1.5 h-1.5 rounded-full ${config.color.replace('text-', 'bg-')}`}
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{
                duration: 1,
                repeat: Infinity,
                delay: i * 0.2,
              }}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}
