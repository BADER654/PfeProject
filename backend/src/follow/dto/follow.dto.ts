// src/follow/dto/follow.dto.ts
import { FollowStatus } from 'utils/constants';

export class UserBriefDto {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  profileImage?: string;
  department?: string;
  bio?: string;
  isOnline?: boolean;
}

export class FollowRequestDto {
  id: number;
  requester: UserBriefDto;
  status: FollowStatus;
  createdAt: Date;
}

export class FollowRelationshipDto {
  id: number;
  user: UserBriefDto;
  followedAt: Date;
  isOnline?: boolean;
}

export class FollowStatsDto {
  followersCount: number;
  followingCount: number;
  friendsCount: number;
  pendingRequestsCount: number;
}

export class FollowResponseDto {
  success: boolean;
  message: string;
  status: FollowStatus;
}

export class UserSearchResultDto {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  profileImage?: string;
  department?: string;
  bio?: string;
  isOnline?: boolean;
  mutualFriendsCount?: number;
  isFollowing?: boolean;
  isFollower?: boolean;
  followStatus?: FollowStatus;
}

export class FriendSuggestionDto {
  user: UserBriefDto;
  mutualFriendsCount: number;
  reason: string;
  score: number;
}
