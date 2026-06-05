import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ChatAnthropic } from '@langchain/anthropic';
import { createReactAgent } from '@langchain/langgraph/prebuilt';
import { HumanMessage } from '@langchain/core/messages';
import { McpService } from '../mcp/mcp.service';

@Injectable()
export class AgentService implements OnModuleInit {
  private readonly logger = new Logger(AgentService.name);
  private agent: ReturnType<typeof createReactAgent> | undefined;

  constructor(private readonly mcpService: McpService) {}

  async onModuleInit(): Promise<void> {
    await this.mcpService.initialize();

    const tools = this.mcpService.getTools();
    const llm = new ChatAnthropic({
      model: 'claude-sonnet-4-6',
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
    // @langchain/anthropic v0.3.x defaults topP/topK to -1 and only clears them
    // for a hardcoded set of older model IDs — claude-sonnet-4-6 is not in that list,
    // so the API rejects top_p: -1. Force them out post-construction.
    (llm as any).topP = undefined;
    (llm as any).topK = undefined;

    this.agent = createReactAgent({ llm, tools });
    this.logger.log(`Agent ready with ${tools.length} MCP tools`);
  }

  async getTranscript(videoUrl: string): Promise<string> {
    if (!this.agent) {
      throw new Error('AgentService is not yet initialised');
    }

    const result = await this.agent.invoke({
      messages: [
        new HumanMessage(`Get the full transcript for this YouTube video: ${videoUrl}`),
      ],
    });

    if (!result.messages.length) {
      throw new Error('Agent returned no messages');
    }

    const lastMessage = result.messages[result.messages.length - 1];
    const content = lastMessage.content;
    return typeof content === 'string' ? content : JSON.stringify(content);
  }
}
