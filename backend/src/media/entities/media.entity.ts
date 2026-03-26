// backend/src/media/entities/media.entity.ts

import { Article } from 'src/article/entities/article.entity';
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

export enum MediaType {
  IMAGE = 'image',
  VIDEO = 'video',
  AUDIO = 'audio',
  DOCUMENT = 'document',
  OTHER = 'other',
}

@Entity('media')
export class Media {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  url: string;

  @Column()
  filename: string;

  @Column()
  mimetype: string;

  @Column({
    type: 'enum',
    enum: MediaType,
    default: MediaType.OTHER,
  })
  type: MediaType;

  @Column({ nullable: true, type: 'bigint' }) // Ajout de la colonne size
  size: number;

  @ManyToOne(() => Article, (article) => article.media, { onDelete: 'CASCADE' })
  article: Article;
}