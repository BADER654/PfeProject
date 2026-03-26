import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Article } from 'src/article/entities/article.entity';
import { ArticleView } from 'src/article/entities/article-view.entity';
import { User } from 'src/users/entities/user.entity';
import { ArticleStatus } from 'utils/constants';

@Injectable()
export class RecommendationService {
  private readonly logger = new Logger(RecommendationService.name);

  constructor(
    @InjectRepository(Article)
    private readonly articleRepository: Repository<Article>,
    @InjectRepository(ArticleView)
    private readonly articleViewRepository: Repository<ArticleView>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async getRecommendations(userId: number, limit = 10): Promise<Article[]> {
    try {
      if (!userId || userId <= 0) {
        this.logger.warn(`Invalid userId: ${userId}`);
        return [];
      }

      const safeLimit = Math.min(Math.max(limit, 1), 50);

      // 1. Get user's interest profile
      const user = await this.userRepository.findOne({
        where: { id: userId },
        relations: [
          'likedArticles', 'likedArticles.category', 'likedArticles.tags',
          'bookmarkedArticles', 'bookmarkedArticles.category', 'bookmarkedArticles.tags',
        ],
      });

      if (!user) {
        this.logger.warn(`User not found: ${userId}`);
        return [];
      }

      const viewedArticleIds = await this.getViewedArticleIds(userId);

      // 2. Extract preferred categories and tags with scores
      const categoryScores = new Map<number, number>();
      const tagScores = new Map<number, number>();
      const interactedIds = new Set<number>();

      // Likes have higher weight (3) than bookmarks (2) than views (1)
      for (const article of user.likedArticles ?? []) {
        interactedIds.add(article.id);
        if (article.category?.id) {
          categoryScores.set(article.category.id, (categoryScores.get(article.category.id) ?? 0) + 3);
        }
        for (const tag of article.tags ?? []) {
          tagScores.set(tag.id, (tagScores.get(tag.id) ?? 0) + 3);
        }
      }

      for (const article of user.bookmarkedArticles ?? []) {
        interactedIds.add(article.id);
        if (article.category?.id) {
          categoryScores.set(article.category.id, (categoryScores.get(article.category.id) ?? 0) + 2);
        }
        for (const tag of article.tags ?? []) {
          tagScores.set(tag.id, (tagScores.get(tag.id) ?? 0) + 2);
        }
      }

      for (const id of viewedArticleIds) {
        interactedIds.add(id);
      }

      // 3. Semantic scoring: similar articles to liked/bookmarked ones
      const semanticCandidates = await this.getSemanticCandidates(user, interactedIds, safeLimit * 3);

      // 4. Behavioral scoring: articles from preferred categories/tags
      const behavioralCandidates = await this.getBehavioralCandidates(
        categoryScores, tagScores, interactedIds, userId, safeLimit * 3
      );

      // 5. Hybrid fusion and final scoring
      const scoreMap = new Map<number, { article: Article; score: number }>();

      for (const { article, similarity } of semanticCandidates) {
        const current = scoreMap.get(article.id)?.score ?? 0;
        scoreMap.set(article.id, { article, score: current + similarity * 0.6 });
      }

      for (const { article, score } of behavioralCandidates) {
        const current = scoreMap.get(article.id)?.score ?? 0;
        scoreMap.set(article.id, { article, score: current + score * 0.4 });
      }

      // 6. Popularity boost
      for (const [id, entry] of scoreMap.entries()) {
        const popularityBoost = Math.log1p(entry.article.viewsCount ?? 0) * 0.01;
        scoreMap.set(id, { ...entry, score: entry.score + popularityBoost });
      }

      // 7. Sort and return
      const sorted = Array.from(scoreMap.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, safeLimit)
        .map((e) => e.article);

      // 8. Fallback to recent popular articles if not enough results
      if (sorted.length < safeLimit) {
        const returnedIds = new Set(sorted.map(a => a.id));
        const fallback = await this.getFallbackArticles(
          new Set([...interactedIds, ...returnedIds]), safeLimit - sorted.length
        );
        return [...sorted, ...fallback];
      }

      return sorted;
    } catch (error) {
      this.logger.error(`Error getting recommendations for user ${userId}:`, error);
      return [];
    }
  }

  // Semantic candidates via pgvector
  private async getSemanticCandidates(
    user: User,
    excludeIds: Set<number>,
    limit: number,
  ): Promise<{ article: Article; similarity: number }[]> {
    try {
      const sourceArticles = [
        ...(user.likedArticles ?? []),
        ...(user.bookmarkedArticles ?? []),
      ].filter((a) => a.id);

      if (sourceArticles.length === 0) return [];

      const sourceIds = sourceArticles.map((a) => a.id);
      
      const vectors = await this.articleRepository.query(
        `SELECT id, embedding_vector_pg FROM articles WHERE id = ANY($1) AND embedding_vector_pg IS NOT NULL`,
        [sourceIds],
      );

      if (!vectors || vectors.length === 0) return [];

      // Calculate centroid (average vector)
      const dim = 768;
      const avg = new Array(dim).fill(0);
      let validVectorCount = 0;

      for (const row of vectors) {
        try {
          let vec: number[];
          
          // Handle different pgvector formats
          if (Array.isArray(row.embedding_vector_pg)) {
            vec = row.embedding_vector_pg;
          } else if (typeof row.embedding_vector_pg === 'string') {
            const cleaned = row.embedding_vector_pg.replace(/[\[\]]/g, '');
            vec = cleaned.split(',').map(Number);
          } else {
            continue;
          }

          if (vec.length !== dim) continue;

          for (let i = 0; i < dim; i++) {
            avg[i] += vec[i];
          }
          validVectorCount++;
        } catch {
          continue;
        }
      }

      if (validVectorCount === 0) return [];

      for (let i = 0; i < dim; i++) {
        avg[i] = avg[i] / validVectorCount;
      }

      const avgString = '[' + avg.map((v) => v.toFixed(8)).join(',') + ']';
      const excludeArray = excludeIds.size > 0 ? [...excludeIds] : [0];

      const results = await this.articleRepository.query(
        `SELECT a.id, ROUND(CAST((1 - (embedding_vector_pg <=> $1::vector)) AS numeric), 4) AS similarity
         FROM articles a
         WHERE a.embedding_vector_pg IS NOT NULL
           AND a.status = $2
           AND a.id != ALL($3)
           AND (1 - (embedding_vector_pg <=> $1::vector)) >= 0.3
         ORDER BY similarity DESC
         LIMIT $4`,
        [avgString, ArticleStatus.PUBLISHED, excludeArray, limit],
      );

      if (!results || results.length === 0) return [];

      const ids = results.map((r) => r.id);
      const articles = await this.articleRepository.find({
        where: { id: In(ids) },
        relations: ['author', 'category', 'tags', 'likes', 'bookmarks'],
      });

      const articleMap = new Map(articles.map((a) => [a.id, a]));

      return results
        .filter((r) => articleMap.has(r.id))
        .map((r) => ({ article: articleMap.get(r.id)!, similarity: Number(r.similarity) }));
    } catch (error) {
      this.logger.error('Error in getSemanticCandidates:', error);
      return [];
    }
  }

  // Behavioral candidates via preferred categories/tags
  private async getBehavioralCandidates(
    categoryScores: Map<number, number>,
    tagScores: Map<number, number>,
    excludeIds: Set<number>,
    userId: number,
    limit: number,
  ): Promise<{ article: Article; score: number }[]> {
    try {
      if (categoryScores.size === 0 && tagScores.size === 0) return [];

      const topCategories = [...categoryScores.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([id]) => id);

      const topTags = [...tagScores.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([id]) => id);

      if (topCategories.length === 0 && topTags.length === 0) return [];

      const excludeArray = excludeIds.size > 0 ? [...excludeIds] : [0];

      const articles = await this.articleRepository
        .createQueryBuilder('article')
        .leftJoinAndSelect('article.author', 'author')
        .leftJoinAndSelect('article.category', 'category')
        .leftJoinAndSelect('article.tags', 'tags')
        .leftJoinAndSelect('article.likes', 'likes')
        .leftJoinAndSelect('article.bookmarks', 'bookmarks')
        .where('article.status = :status', { status: ArticleStatus.PUBLISHED })
        .andWhere('article.id != ALL(:excludeIds)', { excludeIds: excludeArray })
        .andWhere(
          '(category.id = ANY(:categories) OR tags.id = ANY(:tags))',
          { categories: topCategories.length > 0 ? topCategories : [0], tags: topTags.length > 0 ? topTags : [0] },
        )
        .orderBy('article.viewsCount', 'DESC')
        .take(limit)
        .getMany();

      return articles.map((article) => {
        let score = 0;
        if (article.category?.id && categoryScores.has(article.category.id)) {
          score += categoryScores.get(article.category.id)! * 0.5;
        }
        for (const tag of article.tags ?? []) {
          if (tagScores.has(tag.id)) {
            score += tagScores.get(tag.id)! * 0.3;
          }
        }
        return { article, score: Math.min(score / 10, 1) };
      });
    } catch (error) {
      this.logger.error('Error in getBehavioralCandidates:', error);
      return [];
    }
  }

  // Fallback: recent popular articles
  private async getFallbackArticles(excludeIds: Set<number>, limit: number): Promise<Article[]> {
    try {
      const excludeArray = excludeIds.size > 0 ? [...excludeIds] : [0];

      return this.articleRepository
        .createQueryBuilder('article')
        .leftJoinAndSelect('article.author', 'author')
        .leftJoinAndSelect('article.category', 'category')
        .leftJoinAndSelect('article.tags', 'tags')
        .leftJoinAndSelect('article.likes', 'likes')
        .leftJoinAndSelect('article.bookmarks', 'bookmarks')
        .where('article.status = :status', { status: ArticleStatus.PUBLISHED })
        .andWhere('article.id != ALL(:excludeIds)', { excludeIds: excludeArray })
        .andWhere("article.createdAt > NOW() - INTERVAL '30 days'")
        .orderBy('article.viewsCount', 'DESC')
        .take(limit)
        .getMany();
    } catch (error) {
      this.logger.error('Error in getFallbackArticles:', error);
      return [];
    }
  }

  // Get viewed article IDs
  private async getViewedArticleIds(userId: number): Promise<number[]> {
    try {
      const views = await this.articleViewRepository
        .createQueryBuilder('view')
        .innerJoin('view.article', 'article')
        .where('view.userId = :userId', { userId })
        .select(['article.id'])
        .orderBy('view.createdAt', 'DESC')
        .take(100)
        .getRawMany();

      return views
        .map((v) => v.article_id)
        .filter((id): id is number => id !== null && id !== undefined);
    } catch (error) {
      this.logger.error('Error in getViewedArticleIds:', error);
      return [];
    }
  }
}
