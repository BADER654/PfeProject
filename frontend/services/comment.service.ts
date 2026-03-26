// services/comment.service.ts

export interface CommentAuthor {
  id: number;
  firstName: string;
  lastName: string;
  profileImage?: string | null;
}

export interface Comment {
  id: number;
  content: string;
  likes: number;
  isEdited?: boolean;
  isLiked?: boolean;
  author: CommentAuthor;
  parentId?: number | null;
  replies?: Comment[];
  createdAt: string;
}

export interface CreateCommentDto {
  articleId: number;
  content: string;
  parentId?: number;
}

export interface UpdateCommentDto {
  content: string;
}

export interface CommentStats {
  totalComments: number;
  totalLikes: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

class CommentService {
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
      if (response.status === 401) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth_token');
          window.location.href = '/login';
        }
      }

      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
    }

    return response.json() as Promise<T>;
  }

  /**
   * Create a new comment
   * POST /comments
   */
  async create(data: CreateCommentDto): Promise<Comment> {
    const response = await fetch(`${API_URL}/comments`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    return this.handleResponse<Comment>(response);
  }

  /**
   * Get all comments for an article
   * GET /comments/article/:articleId
   */
  async findByArticle(articleId: number): Promise<Comment[]> {
    const response = await fetch(`${API_URL}/comments/article/${articleId}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    return this.handleResponse<Comment[]>(response);
  }

  /**
   * Get comment stats for an article
   * GET /comments/article/:articleId/stats
   */
  async getCommentStats(articleId: number): Promise<CommentStats> {
    const response = await fetch(`${API_URL}/comments/article/${articleId}/stats`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    return this.handleResponse<CommentStats>(response);
  }

  /**
   * Toggle like on a comment
   * POST /comments/:id/like
   */
  async toggleLike(commentId: number): Promise<Comment> {
    const response = await fetch(`${API_URL}/comments/${commentId}/like`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
    });

    return this.handleResponse<Comment>(response);
  }

  /**
   * Update a comment
   * PATCH /comments/:id
   */
  async update(commentId: number, data: UpdateCommentDto): Promise<Comment> {
    const response = await fetch(`${API_URL}/comments/${commentId}`, {
      method: 'PATCH',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data),
    });

    return this.handleResponse<Comment>(response);
  }

  /**
   * Delete a comment
   * DELETE /comments/:id
   */
  async remove(commentId: number): Promise<void> {
    const response = await fetch(`${API_URL}/comments/${commentId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    return this.handleResponse<void>(response);
  }

  /**
   * Get all comments by current user
   * GET /comments/user
   */
  async findByUser(): Promise<Comment[]> {
    const response = await fetch(`${API_URL}/comments/user`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    return this.handleResponse<Comment[]>(response);
  }

  /**
   * Get articles commented by current user
   * GET /comments/user/articles
   */
  async findCommentedArticlesByUser(): Promise<any[]> {
    const response = await fetch(`${API_URL}/comments/user/articles`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    return this.handleResponse<any[]>(response);
  }
}

export const commentService = new CommentService();
