import { BadGatewayException, Body, Controller, Post } from '@nestjs/common';
import { AgentService } from './agent.service';
import { TranscribeDto } from './dto/transcribe.dto';

@Controller('agent')
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  @Post('transcribe')
  async transcribe(@Body() dto: TranscribeDto): Promise<{ transcript: string }> {
    try {
      const transcript = await this.agentService.getTranscript(dto.videoUrl);
      return { transcript };
    } catch (err) {
      throw new BadGatewayException(
        err instanceof Error ? err.message : 'Failed to retrieve transcript',
      );
    }
  }
}
