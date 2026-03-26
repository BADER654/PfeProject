// services/stats.service.ts

export interface TrendingArticleAuthor {
  name: string;
  initials: string;
  department?: string;
}

export interface TrendingArticleCategory {
  name: string;
  slug: string;
}

export interface TrendingArticle {
  id: number;
  title: string;
  description: string;
  content: string;
  category: TrendingArticleCategory;
  author: TrendingArticleAuthor;
  tags: string[];
  publishedAt: string;
  stats: {
    views: number;
    likes: number;
    comments: number;
  };
  trendScore: number;
  rank: number;
}

export interface TrendingArticlesResponse {
  period: { from: string; to: string };
  articles: TrendingArticle[];
}

export interface TopContributor {
  userId: number;
  fullName: string;
  initials: string;
  department?: string;
  articlesCount: number;
  totalViews: number;
  totalLikes: number;
  score: number;
  rank: number;
}

export interface TopContributorsResponse {
  period: { from: string; to: string };
  contributors: TopContributor[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

class StatsService {
  private getAuthHeaders(): HeadersInit {
    if (typeof window === 'undefined') return {};
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    const token = localStorage.getItem('auth_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
    }
    
    return response.json() as Promise<T>;
  }

  async getTrendingArticles(limit: number = 5): Promise<TrendingArticlesResponse> {
    const response = await fetch(`${API_URL}/stats/trending-articles?limit=${limit}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });
    
    return this.handleResponse<TrendingArticlesResponse>(response);
  }

  async getTopContributors(limit: number = 5): Promise<TopContributorsResponse> {
    const response = await fetch(`${API_URL}/stats/top-contributors?limit=${limit}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });
    
    return this.handleResponse<TopContributorsResponse>(response);
  }
}

export const statsService = new StatsService();
