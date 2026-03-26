import { Controller, Get, Query, ParseIntPipe, DefaultValuePipe, UseGuards } from '@nestjs/common';
import { StatsService } from './stats.service';
import { TopContributorsResponseDto } from './dto/top-contributor.dto';
import { TrendingArticlesResponseDto } from './dto/trending-article.dto';
import { DashboardStatsDto } from './dto/dashboard-stats.dto';
import { CategoryStatsResponseDto } from './dto/category-stats.dto';
import { UserActivityResponseDto } from './dto/user-activity.dto';
import { ContentAnalyticsResponseDto } from './dto/content-analytics.dto';
import { EngagementStatsResponseDto } from './dto/engagement-stats.dto';
import { AuthorPerformanceResponseDto } from './dto/author-performance.dto';
import { ContentQualityResponseDto } from './dto/content-quality.dto';
import { ModerationStatsResponseDto } from './dto/moderation-stats.dto';
import { ReadingTimeResponseDto } from './dto/reading-time.dto';
import { TagStatsResponseDto } from './dto/tag-performance.dto';
import { AuthGuard } from 'src/users/guards/auth.guard';

@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  /**
   * GET /stats/top-contributors?limit=5
   *
   * Retourne le classement des contributeurs de la semaine courante
   * trié par score composite (articles × 40 + views × 35 + likes × 25).
   */
  @Get('top-contributors')
  @UseGuards(AuthGuard)
  getTopContributors(
    @Query('limit', new DefaultValuePipe(5), ParseIntPipe) limit: number,
  ): Promise<TopContributorsResponseDto> {
    return this.statsService.getTopContributors(limit);
  }

  /**
   * GET /stats/trending-articles?limit=5
   *
   * Retourne les articles les plus tendances de la semaine courante
   * triés par score composite (views × 40 + likes × 35 + comments × 25).
   * Inclut toutes les données nécessaires pour le modal (content, author, tags…).
   */
  @Get('trending-articles')
  @UseGuards(AuthGuard)
  getTrendingArticles(
    @Query('limit', new DefaultValuePipe(5), ParseIntPipe) limit: number,
  ): Promise<TrendingArticlesResponseDto> {
    return this.statsService.getTrendingArticles(limit);
  }

  @Get('dashboard')
  @UseGuards(AuthGuard)
  getDashboardStats(): Promise<DashboardStatsDto> {
    return this.statsService.getDashboardStats();
  }

  @Get('categories')
  @UseGuards(AuthGuard)
  getCategoryStats(): Promise<CategoryStatsResponseDto> {
    return this.statsService.getCategoryStats();
  }

  @Get('user-activity')
  @UseGuards(AuthGuard)
  getUserActivity(
    @Query('months', new DefaultValuePipe(6), ParseIntPipe) months: number,
  ): Promise<UserActivityResponseDto> {
    return this.statsService.getUserActivity(months);
  }

  @Get('content-analytics')
  @UseGuards(AuthGuard)
  getContentAnalytics(
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ): Promise<ContentAnalyticsResponseDto> {
    return this.statsService.getContentAnalytics(days);
  }

  @Get('engagement')
  @UseGuards(AuthGuard)
  getEngagementStats(
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ): Promise<EngagementStatsResponseDto> {
    return this.statsService.getEngagementStats(limit);
  }

  @Get('authors')
  @UseGuards(AuthGuard)
  getAuthorPerformance(
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<AuthorPerformanceResponseDto> {
    return this.statsService.getAuthorPerformance(limit);
  }

  @Get('quality')
  @UseGuards(AuthGuard)
  getContentQuality(
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ): Promise<ContentQualityResponseDto> {
    return this.statsService.getContentQuality(limit);
  }

  @Get('moderation')
  @UseGuards(AuthGuard)
  getModerationStats(
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ): Promise<ModerationStatsResponseDto> {
    return this.statsService.getModerationStats(days);
  }

  @Get('reading-time')
  @UseGuards(AuthGuard)
  getReadingTimeStats(): Promise<ReadingTimeResponseDto> {
    return this.statsService.getReadingTimeStats();
  }

  @Get('tags')
  @UseGuards(AuthGuard)
  getTagPerformance(): Promise<TagStatsResponseDto> {
    return this.statsService.getTagPerformance();
  }
}