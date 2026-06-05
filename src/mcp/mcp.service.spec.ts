import { Test, TestingModule } from '@nestjs/testing';
import { McpService } from './mcp.service';
import { MultiServerMCPClient } from '@langchain/mcp-adapters';

jest.mock('@langchain/mcp-adapters');

describe('McpService', () => {
  let service: McpService;
  let mockClose: jest.Mock;
  let mockGetTools: jest.Mock;

  const fakeTool = { name: 'get_transcript', description: 'Get YouTube transcript' };

  beforeEach(async () => {
    mockGetTools = jest.fn().mockResolvedValue([fakeTool]);
    mockClose = jest.fn().mockResolvedValue(undefined);

    (MultiServerMCPClient as jest.MockedClass<typeof MultiServerMCPClient>).mockImplementation(
      () => ({ getTools: mockGetTools, close: mockClose }) as any,
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [McpService],
    }).compile();

    service = module.get<McpService>(McpService);
  });

  afterEach(() => {
    jest.resetAllMocks();
    delete process.env.YOUTUBE_MCP_IMAGE;
  });

  it('creates a client with stdio/docker config and loads tools on initialize()', async () => {
    await service.initialize();

    expect(MultiServerMCPClient).toHaveBeenCalledWith({
      youtube: {
        transport: 'stdio',
        command: 'docker',
        args: ['run', '-i', '--rm', 'mcp/youtube-transcript'],
      },
    });
    expect(mockGetTools).toHaveBeenCalled();
    expect(service.getTools()).toEqual([fakeTool]);
  });

  it('uses YOUTUBE_MCP_IMAGE env var when set', async () => {
    process.env.YOUTUBE_MCP_IMAGE = 'mcp/youtube-transcript:latest';
    await service.initialize();

    expect(MultiServerMCPClient).toHaveBeenCalledWith({
      youtube: {
        transport: 'stdio',
        command: 'docker',
        args: ['run', '-i', '--rm', 'mcp/youtube-transcript:latest'],
      },
    });
  });

  it('is idempotent — second initialize() call is a no-op', async () => {
    await service.initialize();
    await service.initialize();

    expect(MultiServerMCPClient).toHaveBeenCalledTimes(1);
  });

  it('falls back to default image when YOUTUBE_MCP_IMAGE is not set', async () => {
    delete process.env.YOUTUBE_MCP_IMAGE;
    await service.initialize();

    const call = (MultiServerMCPClient as jest.MockedClass<typeof MultiServerMCPClient>).mock.calls[0][0] as any;
    expect(call.youtube.args).toContain('mcp/youtube-transcript');
  });

  it('calls close() on module destroy', async () => {
    await service.initialize();
    await service.onModuleDestroy();

    expect(mockClose).toHaveBeenCalled();
  });

  it('does not throw on destroy if never initialized', async () => {
    await expect(service.onModuleDestroy()).resolves.not.toThrow();
  });

  it('handles concurrent initialize() calls without creating duplicate clients', async () => {
    await Promise.all([service.initialize(), service.initialize()]);

    expect(MultiServerMCPClient).toHaveBeenCalledTimes(1);
    expect(service.getTools()).toEqual([fakeTool]);
  });

  it('returns empty tools array before initialize() is called', () => {
    expect(service.getTools()).toEqual([]);
  });
});
