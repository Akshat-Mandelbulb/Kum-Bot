import { motion } from "framer-motion";
import { Building2, FileText, HelpCircle, TrendingUp, Users, MapPin, Shield, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";

interface WelcomeScreenProps {
  onQuestionClick: (question: string) => void;
}

const quickQuestions = [
  {
    icon: Building2,
    title: "Single Window System",
    question: "What is Karnataka's Single Window Clearance System?",
    gradient: "from-blue-500/20 to-blue-600/10",
    iconColor: "text-blue-500",
  },
  {
    icon: TrendingUp,
    title: "Incentives & Benefits",
    question: "What incentives are available for investors in Karnataka?",
    gradient: "from-green-500/20 to-green-600/10",
    iconColor: "text-green-500",
  },
  {
    icon: FileText,
    title: "Registration Process",
    question: "What is the registration process for Karnataka Single Window System?",
    gradient: "from-purple-500/20 to-purple-600/10",
    iconColor: "text-purple-500",
  },
  {
    icon: HelpCircle,
    title: "Application & Approval",
    question: "What is the process of obtaining approvals through Karnataka SWS?",
    gradient: "from-orange-500/20 to-orange-600/10",
    iconColor: "text-orange-500",
  },
  {
    icon: Users,
    title: "Karnataka Udyog Mitra",
    question: "What is Karnataka Udyog Mitra and what is its role?",
    gradient: "from-cyan-500/20 to-cyan-600/10",
    iconColor: "text-cyan-500",
  },
  {
    icon: MapPin,
    title: "Zone Information",
    question: "How many zones are there in Karnataka for claiming incentives?",
    gradient: "from-pink-500/20 to-pink-600/10",
    iconColor: "text-pink-500",
  },
];

export function WelcomeScreen({ onQuestionClick }: WelcomeScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center min-h-[70vh] py-8"
    >
      <div className="text-center max-w-2xl mb-10">
        <motion.div
          initial={{ scale: 0.8, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.6, type: "spring" }}
          className="relative w-24 h-24 mx-auto mb-8"
        >
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary via-primary to-orange-500 blur-xl opacity-40" />
          <div className="relative w-full h-full rounded-2xl bg-gradient-to-br from-primary via-primary to-orange-500 flex items-center justify-center shadow-2xl shadow-primary/30">
            <Building2 className="w-12 h-12 text-white" />
          </div>
          <motion.div
            className="absolute -top-2 -right-2 w-8 h-8 rounded-lg bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center shadow-lg"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Sparkles className="w-4 h-4 text-white" />
          </motion.div>
        </motion.div>

        <motion.h1 
          className="text-3xl md:text-4xl font-bold mb-4 bg-gradient-to-r from-foreground via-foreground to-foreground/70 bg-clip-text"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          Welcome to KUM Bot
        </motion.h1>
        <motion.p 
          className="text-muted-foreground text-base md:text-lg leading-relaxed"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          Your intelligent AI assistant for the{" "}
          <span className="text-primary font-medium">Karnataka Government Investment Portal</span>.
          <br className="hidden sm:block" />
          Get instant answers about policies, incentives, and procedures.
        </motion.p>
      </div>

      <motion.div 
        className="w-full max-w-3xl"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <p className="text-sm text-muted-foreground mb-4 text-center font-medium">
          Popular questions to get started
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickQuestions.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.5 + idx * 0.08 }}
            >
              <Card
                className={`p-4 cursor-pointer hover-elevate transition-all group bg-gradient-to-br ${item.gradient} border-border/50 hover:border-border`}
                onClick={() => onQuestionClick(item.question)}
                data-testid={`card-quick-question-${idx}`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl bg-background/80 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-sm`}>
                    <item.icon className={`w-5 h-5 ${item.iconColor}`} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm mb-0.5">{item.title}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {item.question}
                    </p>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 1 }}
        className="mt-10 flex items-center gap-3 text-xs text-muted-foreground"
      >
        <Shield className="w-4 h-4" />
        <span>Powered by Azure AI Search & OpenAI GPT-4o</span>
      </motion.div>
    </motion.div>
  );
}
