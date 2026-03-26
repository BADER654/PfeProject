// services/follow.service.ts

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

// Types

// Follow status enum (must match backend FollowStatus)
export enum FollowStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
}

export interface FollowingStatusResponse {
  isFollowing: boolean;
  status?: FollowStatus | null;
}

export interface UserSearchResultDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  profileImage?: string;
  isFollowing: boolean;
  hasPendingRequest: boolean;
  isOnline?: boolean;
  lastSeenAt?: Date | string | null;
}

export interface FriendSuggestionDto {
  user: UserBriefDto;
  mutualFriendsCount: number;
  reason: string;
  score: number;
}

export interface FollowRequestDto {
  id: number;
  requesterId: number;
  requester: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    profileImage?: string;
    isOnline?: boolean;
    lastSeenAt?: Date | string | null;
  };
  recipientId: number;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface UserBriefDto {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  profileImage?: string;
  department?: string;
  bio?: string;
  isOnline?: boolean;
  lastSeenAt?: Date | string | null;
  email?: string;
}

export interface FollowRelationshipDto {
  id: number;
  user: UserBriefDto;
  followedAt?: string;
  isOnline?: boolean;
}

export interface FollowStatsDto {
  followersCount: number;
  followingCount: number;
  friendsCount: number;
  pendingRequestsCount: number;
}

export interface FollowResponseDto {
  success: boolean;
  message: string;
  relationship?: {
    id: number;
    followerId: number;
    followingId: number;
    status: string;
    createdAt: string;
  };
}

export interface CancelUnfollowResponse {
  success: boolean;
  message: string;
}

export interface FollowingStatusResponse {
  isFollowing: boolean;
}

class FollowService {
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
          window.location.href = '/signin';
        }
      }

      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
    }

    return response.json() as Promise<T>;
  }

  // ─────────────────────────────────────────────────────────────
  // BF4 – User Search
  // ─────────────────────────────────────────────────────────────

  /**
   * Search users by name
   * GET /follow/search?query=John&limit=10
   */
  async searchUsers(query: string, limit: number = 10): Promise<UserSearchResultDto[]> {
    const params = new URLSearchParams({ query, limit: limit.toString() });
    const response = await fetch(`${API_URL}/follow/search?${params}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<UserSearchResultDto[]>(response);
  }

  /**
   * Get friend suggestions
   * GET /follow/suggestions?limit=10
   */
  async getFriendSuggestions(limit: number = 10): Promise<FriendSuggestionDto[]> {
    const params = new URLSearchParams({ limit: limit.toString() });
    const response = await fetch(`${API_URL}/follow/suggestions?${params}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FriendSuggestionDto[]>(response);
  }

  // ─────────────────────────────────────────────────────────────
  // BF5 – Follow Request Management
  // ─────────────────────────────────────────────────────────────

  /**
   * Send a follow request
   * POST /follow/request/:userId
   */
  async sendFollowRequest(userId: number): Promise<FollowResponseDto> {
    const response = await fetch(`${API_URL}/follow/request/${userId}`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowResponseDto>(response);
  }

  /**
   * Accept a follow request
   * POST /follow/accept/:requesterId
   */
  async acceptFollowRequest(requesterId: number): Promise<FollowResponseDto> {
    const response = await fetch(`${API_URL}/follow/accept/${requesterId}`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowResponseDto>(response);
  }

  /**
   * Reject a follow request
   * POST /follow/reject/:requesterId
   */
 // Dans follow.service.ts
async rejectFollowRequest(requesterId: number): Promise<FollowResponseDto> {
  try {
    // D'abord essayer de rejeter une demande en attente
    const response = await fetch(`${API_URL}/follow/reject/${requesterId}`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });
    
    if (response.ok) {
      return this.handleResponse<FollowResponseDto>(response);
    }
    
    // Si ça échoue (pas de demande en attente), essayer de supprimer l'abonné
    if (response.status === 404) {
      const removeResponse = await fetch(`${API_URL}/follow/follower/${requesterId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
        credentials: 'include',
      });
      
      if (removeResponse.ok) {
        return {
          success: true,
          message: 'Follower removed successfully',
        };
      }
    }
    
    throw new Error('Could not process request');
  } catch (error) {
    console.error('Error in rejectFollowRequest:', error);
    throw error;
  }
}
  /**
   * Cancel a sent follow request
   * DELETE /follow/cancel/:userId
   */
  async cancelFollowRequest(userId: number): Promise<CancelUnfollowResponse> {
    const response = await fetch(`${API_URL}/follow/cancel/${userId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<CancelUnfollowResponse>(response);
  }

  /**
   * Get pending follow requests (received)
   * GET /follow/requests/pending
   */
  async getPendingRequests(): Promise<FollowRequestDto[]> {
    const response = await fetch(`${API_URL}/follow/requests/pending`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowRequestDto[]>(response);
  }

  /**
   * Get sent follow requests
   * GET /follow/requests/sent
   */
  async getSentRequests(): Promise<FollowRequestDto[]> {
    const response = await fetch(`${API_URL}/follow/requests/sent`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowRequestDto[]>(response);
  }

  // ─────────────────────────────────────────────────────────────
  // BF6 – Friends List
  // ─────────────────────────────────────────────────────────────

  /**
   * Get user's friends (mutual follows)
   * GET /follow/friends
   */
  async getFriends(): Promise<FollowRelationshipDto[]> {
    const response = await fetch(`${API_URL}/follow/friends`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowRelationshipDto[]>(response);
  }

  /**
   * Get user's friends for a specific user
   * GET /follow/friends/:userId
   */
  async getUserFriends(userId: number): Promise<FollowRelationshipDto[]> {
    const response = await fetch(`${API_URL}/follow/friends/${userId}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowRelationshipDto[]>(response);
  }

  /**
   * Get user's followers
   * GET /follow/followers
   */
  async getFollowers(): Promise<FollowRelationshipDto[]> {
    const response = await fetch(`${API_URL}/follow/followers`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowRelationshipDto[]>(response);
  }

  /**
   * Get user's followers for a specific user
   * GET /follow/followers/:userId
   */
  async getUserFollowers(userId: number): Promise<FollowRelationshipDto[]> {
    const response = await fetch(`${API_URL}/follow/followers/${userId}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowRelationshipDto[]>(response);
  }

  /**
   * Get users that the current user is following
   * GET /follow/following
   */
  async getFollowing(): Promise<FollowRelationshipDto[]> {
    const response = await fetch(`${API_URL}/follow/following`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowRelationshipDto[]>(response);
  }

  /**
   * Get users that a specific user is following
   * GET /follow/following/:userId
   */
  async getUserFollowing(userId: number): Promise<FollowRelationshipDto[]> {
    const response = await fetch(`${API_URL}/follow/following/${userId}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowRelationshipDto[]>(response);
  }

  /**
   * Unfollow a user
   * DELETE /follow/unfollow/:userId
   */
  async unfollow(userId: number): Promise<CancelUnfollowResponse> {
    const response = await fetch(`${API_URL}/follow/unfollow/${userId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<CancelUnfollowResponse>(response);
  }

  /**
   * Remove a follower
   * DELETE /follow/follower/:followerId
   */
  async removeFollower(followerId: number): Promise<CancelUnfollowResponse> {
    const response = await fetch(`${API_URL}/follow/follower/${followerId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<CancelUnfollowResponse>(response);
  }

  // ─────────────────────────────────────────────────────────────
  // Stats & Status
  // ─────────────────────────────────────────────────────────────

  /**
   * Get follow stats for the current user
   * GET /follow/stats
   */
  async getFollowStats(): Promise<FollowStatsDto> {
    const response = await fetch(`${API_URL}/follow/stats`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowStatsDto>(response);
  }

  /**
   * Get follow stats for a specific user
   * GET /follow/stats/:userId
   */
  async getUserFollowStats(userId: number): Promise<FollowStatsDto> {
    const response = await fetch(`${API_URL}/follow/stats/${userId}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowStatsDto>(response);
  }

  /**
   * Check if following a specific user
   * GET /follow/status/:userId
   */
  async isFollowing(userId: number): Promise<FollowingStatusResponse> {
    const response = await fetch(`${API_URL}/follow/status/${userId}`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
      credentials: 'include',
    });

    return this.handleResponse<FollowingStatusResponse>(response);
  }
}

export const followService = new FollowService();
