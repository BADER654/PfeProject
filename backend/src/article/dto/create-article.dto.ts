import { IsString, IsNotEmpty, IsInt, IsArray, IsEnum, IsOptional, ValidateNested } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { CreateMediaDto } from '../../media/dto/create-media.dto'; // Importe le DTO du Media
import { ArticleStatus } from 'utils/constants';

export class CreateArticleDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  content: string; // Le Markdown avec les URLs des images

  @Transform(({ value }) => Number(value))
  @IsInt()
  @IsNotEmpty()
  categoryId: number;

  @Transform(({ value }) => {
    if (!value) return undefined;
    if (Array.isArray(value)) {
      return value.map((item) => Number(item));
    }
    return value;
  })
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  tagIds?: number[]; // IDs des tags existants

  @IsEnum(ArticleStatus)
  @IsOptional()
  status?: ArticleStatus;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreateMediaDto) // Important pour la validation des objets imbriqués
  media?: CreateMediaDto[]; 
}