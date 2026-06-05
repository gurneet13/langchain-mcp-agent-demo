import { Test, TestingModule } from '@nestjs/testing';
import { AgentController } from './agent.controller';
import { AgentService } from './agent.service';

describe('AgentController', () => {
  let controller: AgentController;
  let agentService: jest.Mocked<AgentService>;

  beforeEach(async () => {
    agentService = {
      getTranscript: jest.fn().mockResolvedValue('Test transcript content.'),
      onModuleInit: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AgentController],
      providers: [{ provide: AgentService, useValue: agentService }],
    }).compile();

    controller = module.get<AgentController>(AgentController);
  });

  afterEach(() => jest.resetAllMocks());

  it('calls getTranscript with the videoUrl from the request body', async () => {
    const result = await controller.transcribe({
      videoUrl: 'https://www.youtube.com/watch?v=abc123',
    });

    expect(agentService.getTranscript).toHaveBeenCalledWith(
      'https://www.youtube.com/watch?v=abc123',
    );
    expect(result).toEqual({ transcript: 'Test transcript content.' });
  });

  it('throws BadGatewayException when getTranscript rejects', async () => {
    agentService.getTranscript.mockRejectedValue(new Error('Service failure'));

    await expect(
      controller.transcribe({ videoUrl: 'https://www.youtube.com/watch?v=abc123' }),
    ).rejects.toThrow('Service failure');
  });
});
