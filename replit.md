# KUM Bot - Karnataka Investment Portal Assistant

## Overview

KUM Bot is an intelligent AI chatbot for the Karnataka Government Investment Portal. It provides instant answers about investment policies, incentives, and procedures using a Retrieval-Augmented Generation (RAG) system powered by Azure AI Search.

The application scrapes FAQ data from the Invest Karnataka website, indexes it in Azure AI Search with vector embeddings, and uses OpenAI's GPT models to provide conversational, context-aware responses with source citations and reasoning transparency.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state and caching
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Animations**: Framer Motion for smooth UI transitions
- **Theme Support**: Light/dark mode with system preference detection

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **Build Tool**: Vite for frontend, esbuild for server bundling
- **API Design**: RESTful endpoints under `/api/*` prefix

### Data Flow
1. Web scraper extracts FAQ pairs from Invest Karnataka portal using Firecrawl API
2. FAQ content is vectorized using OpenAI's text-embedding-3-small model
3. Documents are indexed in Azure AI Search with semantic configuration
4. User queries trigger hybrid search (vector + keyword) for relevant FAQs
5. RAG agent reasons over retrieved documents and generates contextual responses

### Key Design Patterns
- **Agentic RAG**: The system includes a reasoning step that analyzes retrieved documents before generating responses, providing transparency through a "thought process" feature
- **Hybrid Search**: Combines vector similarity search with semantic ranking for better retrieval
- **Session-based Chat**: Each user session maintains conversation context with unique session IDs
- **In-memory Storage**: Default storage implementation uses Maps for development; schema ready for PostgreSQL migration

### Database Schema
- **users**: Basic authentication table (id, username, password)
- **chat_messages**: Stores conversation history with session tracking, thought process, and sources
- **faq_documents**: Cached FAQ data with embeddings for local reference

## External Dependencies

### Required Environment Variables
- `DATABASE_URL`: PostgreSQL connection string (for production)
- `AZURE_SEARCH_ENDPOINT`: Azure AI Search service endpoint
- `AZURE_SEARCH_API_KEY`: Azure AI Search admin API key
- `OPENAI_API_KEY`: OpenAI API key for embeddings and chat completions
- `FIRECRAWL_API_KEY`: Firecrawl API key for web scraping (optional - falls back to default FAQs)

### Third-Party Services
- **Azure AI Search**: Vector store and semantic search index named "kum-bot"
- **OpenAI API**: GPT-4o-mini for chat, text-embedding-3-small for embeddings
- **Firecrawl**: Web scraping service for FAQ extraction from investkarnataka.co.in

### Database
- **Drizzle ORM** with PostgreSQL dialect
- Schema defined in `shared/schema.ts`
- Migrations output to `./migrations` directory
- Use `npm run db:push` to sync schema changes