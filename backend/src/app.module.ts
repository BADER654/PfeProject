import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ArticleModule } from './article/article.module';
import { CategoryModule } from './category/category.module';
import { TagModule } from './tag/tag.module';
import { CommentModule } from './comment/comment.module';
import { Comment } from './comment/entities/comment.entity';
import { Tag } from './tag/entities/tag.entity';
import { Category } from './category/entities/category.entity';
import { ArticleVersion } from './article/entities/article-version.entity';
import { Article } from './article/entities/article.entity';
import { User } from './users/entities/user.entity';
import { MailModule } from './mail/mail.module';
import { MediaModule } from './media/media.module';
import { NotificationModule } from './notification/notification.module';
import { RagModule } from './rag/rag.module';
import { ContentModerationModule } from './content-moderation/content-moderation.module';
import { StatsModule } from './stats/stats.module';
import { RecommendationModule } from './recommendation/recommendation.module';
import { FollowModule } from './follow/follow.module';
import { SearchModule } from './search/search.module';
import { ChatModule } from './chat/chat.module';

@Module({
  imports: [
    UsersModule,
    MailModule,
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DATABASE_HOST', 'localhost'),
        port: configService.get<number>('DATABASE_PORT', 5432),
        username: configService.get('DATABASE_USER', 'postgres'),
        password: configService.get('DATABASE_PASSWORD', 'postgres'),
        database: configService.get('DATABASE_NAME', 'pfe_db'),
        entities: [
          Article, 
          ArticleVersion, 
          Category, 
          Tag, 
          Comment,
          User,
        ],
        autoLoadEntities: true,
        synchronize: false, // dev only
      }),
    }),
    ArticleModule,
    CategoryModule,
    TagModule,
    CommentModule,
    NotificationModule,
    MediaModule,
    RagModule,
    ContentModerationModule,
    StatsModule,
    RecommendationModule,
    FollowModule,
    SearchModule,
    ChatModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
