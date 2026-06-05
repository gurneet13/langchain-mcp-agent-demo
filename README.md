# langchain-mcp-agent

A NestJS REST API that wraps a LangGraph ReAct agent backed by a YouTube MCP (Model Context Protocol) server. Send it a YouTube URL and it returns the full video transcript.

## How it works

1. On startup, the app spawns a `mcp/youtube-transcript` Docker container over `stdio` as an MCP server.
2. The MCP tools exposed by that container are loaded into a LangGraph ReAct agent powered by Anthropic.
3. A `POST /agent/transcribe` endpoint accepts a YouTube URL, runs the agent to fetch the transcript, and returns it as JSON.

```
POST /agent/transcribe
{ "videoUrl": "https://www.youtube.com/watch?v=..." }

→ { "transcript": "..." }
```

## Stack

| Layer               | Technology                                         |
| ------------------- | -------------------------------------------------- |
| HTTP framework      | NestJS 10                                          |
| Agent orchestration | LangGraph (`@langchain/langgraph`)                 |
| LLM                 | Anthropic (`@langchain/anthropic`)                 |
| MCP integration     | `@langchain/mcp-adapters` (`MultiServerMCPClient`) |
| MCP server          | `mcp/youtube-transcript` (Docker)                  |

## Prerequisites

- Node.js 20+
- Docker (must be running — the YouTube MCP server is a container)
- An Anthropic API key

## Setup

```bash
npm install
```

Create a `.env` file in the project root:

```env
ANTHROPIC_API_KEY=your_key_here
# Optional: override the default Docker image
# YOUTUBE_MCP_IMAGE=mcp/youtube-transcript
```

## Running

```bash
# development (watch mode)
npm run start:dev

# production
npm run build
npm run start:prod
```

The server starts on `http://localhost:3000` by default.

## Usage

```bash
curl -X POST http://localhost:3000/agent/transcribe \
  -H "Content-Type: application/json" \
  -d '{"videoUrl": "https://youtu.be/i53Gi_K3o7I?si=9o7-F136TYwMyNI-"}'
```

## Testing

```bash
npm test          # unit tests
npm run test:cov  # with coverage
```
