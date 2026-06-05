import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { MultiServerMCPClient } from '@langchain/mcp-adapters';
import type { StructuredToolInterface } from '@langchain/core/tools';

@Injectable()
export class McpService implements OnModuleDestroy {
  private readonly logger = new Logger(McpService.name);
  private client: MultiServerMCPClient | null = null;
  private tools: StructuredToolInterface[] = [];
  private initPromise: Promise<void> | null = null;

  async initialize(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = this._doInitialize();
    return this.initPromise;
  }

  private async _doInitialize(): Promise<void> {
    const image = process.env.YOUTUBE_MCP_IMAGE ?? 'mcp/youtube-transcript';

    this.logger.log(`Spawning YouTube MCP container: ${image}`);
    this.client = new MultiServerMCPClient({
      youtube: {
        transport: 'stdio',
        command: 'docker',
        args: ['run', '-i', '--rm', image],
      },
    });

    try {
      this.tools = await this.client.getTools();
    } catch (err) {
      this.client = null;
      this.initPromise = null;
      throw err;
    }

    this.logger.log(`Loaded ${this.tools.length} tools from YouTube MCP server`);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) await this.client.close();
  }

  getTools(): StructuredToolInterface[] {
    return this.tools;
  }
}
