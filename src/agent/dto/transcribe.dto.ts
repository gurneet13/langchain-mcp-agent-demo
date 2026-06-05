import { IsNotEmpty, IsString, IsUrl } from 'class-validator';

export class TranscribeDto {
  @IsString()
  @IsNotEmpty()
  @IsUrl(
    { host_whitelist: ['www.youtube.com', 'youtu.be', 'youtube.com'] },
    { message: 'videoUrl must be a valid YouTube URL' },
  )
  videoUrl: string;
}
