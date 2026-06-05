import { Test, TestingModule } from '@nestjs/testing';
import { AgentService } from './agent.service';
import { McpService } from '../mcp/mcp.service';
import { createReactAgent } from '@langchain/langgraph/prebuilt';
import { AIMessage } from '@langchain/core/messages';

jest.mock('@langchain/langgraph/prebuilt');
jest.mock('@langchain/anthropic', () => ({
  ChatAnthropic: jest.fn().mockImplementation(() => ({})),
}));

describe('AgentService', () => {
  let service: AgentService;
  let mcpService: jest.Mocked<McpService>;
  let mockInvoke: jest.Mock;

  beforeEach(async () => {
    mockInvoke = jest.fn().mockResolvedValue({
      messages: [new AIMessage('Here is the transcript: Hello world.')],
    });

    (createReactAgent as jest.Mock).mockReturnValue({ invoke: mockInvoke });

    mcpService = {
      initialize: jest.fn().mockResolvedValue(undefined),
      getTools: jest.fn().mockReturnValue([{ name: 'get_transcript' }]),
      onModuleDestroy: jest.fn(),
    } as any;

    process.env.ANTHROPIC_API_KEY = 'test-api-key';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AgentService,
        { provide: McpService, useValue: mcpService },
      ],
    }).compile();

    service = module.get<AgentService>(AgentService);
    await service.onModuleInit();
  });

  afterEach(() => {
    jest.resetAllMocks();
    delete process.env.ANTHROPIC_API_KEY;
  });

  it('calls mcpService.initialize() and creates the agent on module init', () => {
    expect(mcpService.initialize).toHaveBeenCalled();
    expect(createReactAgent).toHaveBeenCalledWith(
      expect.objectContaining({ tools: [{ name: 'get_transcript' }] }),
    );
  });

  it('invokes the agent with the video URL and returns the last message content', async () => {
    const result = await service.getTranscript('https://www.youtube.com/watch?v=abc123');

    expect(mockInvoke).toHaveBeenCalledWith({
      messages: expect.arrayContaining([
        expect.objectContaining({
          content: expect.stringContaining('https://www.youtube.com/watch?v=abc123'),
        }),
      ]),
    });
    expect(result).toBe('Here is the transcript: Hello world.');
  });
});
