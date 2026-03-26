import { Controller, Get, Query, UseGuards, ParseIntPipe, DefaultValuePipe } from '@nestjs/common';
import { RecommendationService } from './recommendation.service';
import { AuthGuard } from 'src/users/guards/auth.guard';
import type { JwtPayloadType } from 'utils/types';
import { CurrentPayload } from 'src/users/decorators/current-payload.decorator';

@Controller('api/recommendations')
@UseGuards(AuthGuard)
export class RecommendationController {
  constructor(private readonly recommendationService: RecommendationService) {}

  @Get()
  @UseGuards(AuthGuard)
  async getRecommendations(
    @CurrentPayload() payload: JwtPayloadType,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    const safeLimit = Math.min(Math.max(limit, 1), 50);
    const userId = payload.sub;

    const articles = await this.recommendationService.getRecommendations(userId, safeLimit);

    return {
      success: true,
      count: articles.length,
      data: articles.map(article => {
        const isLiked = article.likes?.some(like => like.id === userId) ?? false;
        const isBookmarked = article.bookmarks?.some(bookmark => bookmark.id === userId) ?? false;

        return {
          id: article.id,
          title: article.title,
          content: article.content,
          description: article.content 
            ? article.content.substring(0, 150) + (article.content.length > 150 ? '...' : '')
            : '',
          status: article.status,
          viewsCount: article.viewsCount || 0,
          createdAt: article.createdAt,
          updatedAt: article.updatedAt,

          author: article.author ? {
            id: article.author.id,
            name: [article.author.firstName, article.author.lastName].filter(Boolean).join(' ') || 'Utilisateur',
            initials: ((article.author.firstName?.charAt(0) || '') + (article.author.lastName?.charAt(0) || '')).toUpperCase() || 'U',
            department: article.author.role || 'Membre',
            avatar: article.author.profileImage,
          } : null,

          category: article.category ? {
            id: article.category.id,
            name: article.category.name,
            slug: article.category.name?.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || '',
          } : null,

          tags: article.tags?.map(tag => tag?.name).filter((name): name is string => Boolean(name)) || [],

          stats: {
            likes: article.likes?.length || 0,
            comments: article.comments?.length || 0,
            views: article.viewsCount || 0,
          },

          isLiked,
          isBookmarked,
          isFeatured: (article.viewsCount || 0) > 1000,
        };
      }),
    };
  }
}
