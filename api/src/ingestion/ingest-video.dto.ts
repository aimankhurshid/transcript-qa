import { Matches } from 'class-validator';

export class IngestVideoDto {
  @Matches(/^[\w-]{11}$/, { message: 'youtubeId must be the 11 character video id' })
  youtubeId: string;
}
