// src/follow/follow.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, ILike, DataSource, Not, IsNull } from 'typeorm';
import { Follow } from './entities/follow.entity';
import { User } from 'src/users/entities/user.entity';
import { FollowStatus, NotificationType } from 'utils/constants';
import { NotificationService } from 'src/notification/notification.service';
import {
  UserBriefDto,
  FollowRequestDto,
  FollowRelationshipDto,
  FollowStatsDto,
  FollowResponseDto,
  UserSearchResultDto,
  FriendSuggestionDto,
} from './dto/follow.dto';

@Injectable()
export class FollowService {
  private readonly logger = new Logger(FollowService.name);

  constructor(
    @InjectRepository(Follow)
    private readonly followRepository: Repository<Follow>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly notificationService: NotificationService,
    private readonly dataSource: DataSource,
  ) {}

  // ─────────────────────────────────────────────────────────────
  // BF4 – User Search
  // ─────────────────────────────────────────────────────────────

  /**
   * Search users by name
   */
  async searchUsers(
    query: string,
    currentUserId: number,
    limit: number = 10,
  ): Promise<UserSearchResultDto[]> {
    if (!query || query.trim().length < 2) {
      return [];
    }

    const searchTerm = query.trim();

    // Search by firstName or lastName
    const users = await this.userRepository.find({
      where: [
        { firstName: ILike(`%${searchTerm}%`) as any, id: Not(currentUserId) },
        { lastName: ILike(`%${searchTerm}%`) as any, id: Not(currentUserId) },
        { department: ILike(`%${searchTerm}%`) as any, id: Not(currentUserId) },
      ],
      take: limit,
    });

    // Get follow status for each user
    const userIds = users.map(u => u.id);
    const follows = await this.followRepository.find({
      where: [
        { follower: { id: currentUserId }, following: In(userIds) },
        { follower: In(userIds), following: { id: currentUserId } },
      ],
      relations: ['follower', 'following'],
    });

    const followMap = new Map<string, Follow>();
    for (const f of follows) {
      const key = `${f.follower.id}-${f.following.id}`;
      followMap.set(key, f);
    }

    // Calculate mutual friends count
    const results: UserSearchResultDto[] = [];
    for (const user of users) {
      const isFollowingKey = `${currentUserId}-${user.id}`;
      const isFollowerKey = `${user.id}-${currentUserId}`;
      
      const followingRelation = followMap.get(isFollowingKey);
      const followerRelation = followMap.get(isFollowerKey);

      const mutualFriendsCount = await this.getMutualFriendsCount(currentUserId, user.id);

      results.push({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: `${user.firstName} ${user.lastName}`,
        profileImage: user.profileImage,
        department: user.department,
        bio: user.bio,
        isOnline: user.isOnline,
        mutualFriendsCount,
        isFollowing: followingRelation?.status === FollowStatus.ACCEPTED,
        isFollower: followerRelation?.status === FollowStatus.ACCEPTED,
        followStatus: followingRelation?.status,
      });
    }

    // Sort by relevance: mutual friends first, then online status
    results.sort((a, b) => {
      const aMutual = a.mutualFriendsCount ?? 0;
      const bMutual = b.mutualFriendsCount ?? 0;
      if (aMutual !== bMutual) {
        return bMutual - aMutual;
      }
      if (a.isOnline !== b.isOnline) {
        return a.isOnline ? -1 : 1;
      }
      return 0;
    });

    return results;
  }

  /**
   * Get friend suggestions based on mutual friends and department
   */
  async getFriendSuggestions(
    currentUserId: number,
    limit: number = 10,
  ): Promise<FriendSuggestionDto[]> {
    // Get current user's friends (accepted follows)
    const currentUserFollows = await this.followRepository.find({
      where: [
        { follower: { id: currentUserId }, status: FollowStatus.ACCEPTED },
        { following: { id: currentUserId }, status: FollowStatus.ACCEPTED },
      ],
      relations: ['follower', 'following'],
    });

    const friendIds = new Set<number>();
    for (const f of currentUserFollows) {
      if (f.follower.id === currentUserId) {
        friendIds.add(f.following.id);
      } else {
        friendIds.add(f.follower.id);
      }
    }
    friendIds.add(currentUserId); // Exclude self

    // Get current user info for department matching
    const currentUser = await this.userRepository.findOne({
      where: { id: currentUserId },
    });

    // Find friends of friends (2nd degree connections)
    const friendsOfFriends = await this.dataSource.query(
      `
      WITH my_friends AS (
        SELECT 
          CASE 
            WHEN "followerId" = $1 THEN "followingId"
            ELSE "followerId"
          END as friend_id
        FROM follows
        WHERE ("followerId" = $1 OR "followingId" = $1)
        AND status = 'accepted'
      )
      SELECT 
        u.id,
        u."firstName",
        u."lastName",
        u."profileImage",
        u.department,
        u.bio,
        u."isOnline",
        COUNT(DISTINCT fof.friend_id) as mutual_count
      FROM users u
      INNER JOIN follows f1 ON (f1."followerId" = u.id OR f1."followingId" = u.id)
      INNER JOIN my_friends fof ON (
        (f1."followerId" = fof.friend_id AND f1."followingId" = u.id)
        OR (f1."followingId" = fof.friend_id AND f1."followerId" = u.id)
      )
      WHERE u.id != $1
        AND u.id NOT IN (SELECT friend_id FROM my_friends)
        AND f1.status = 'accepted'
      GROUP BY u.id
      ORDER BY mutual_count DESC, u."isOnline" DESC
      LIMIT $2
      `,
      [currentUserId, limit],
    );

    // Also get users from same department
    let departmentUsers: any[] = [];
    if (currentUser?.department) {
      departmentUsers = await this.userRepository.find({
        where: {
          department: currentUser.department,
          id: Not(In([...friendIds])),
        },
        take: 5,
      });
    }

    // Combine and format suggestions
    const suggestions: FriendSuggestionDto[] = [];
    const addedIds = new Set<number>();

    // Add friends of friends first
    for (const fof of friendsOfFriends) {
      if (!addedIds.has(fof.id)) {
        addedIds.add(fof.id);
        suggestions.push({
          user: {
            id: fof.id,
            firstName: fof.firstName,
            lastName: fof.lastName,
            fullName: `${fof.firstName} ${fof.lastName}`,
            profileImage: fof.profileImage,
            department: fof.department,
            bio: fof.bio,
            isOnline: fof.isOnline,
          },
          mutualFriendsCount: parseInt(fof.mutual_count) || 0,
          reason: fof.mutual_count > 0 ? 'Mutual friends' : 'Suggested for you',
          score: parseInt(fof.mutual_count) * 10 + (fof.isOnline ? 5 : 0),
        });
      }
    }

    // Add department colleagues
    for (const du of departmentUsers) {
      if (!addedIds.has(du.id)) {
        addedIds.add(du.id);
        suggestions.push({
          user: {
            id: du.id,
            firstName: du.firstName,
            lastName: du.lastName,
            fullName: `${du.firstName} ${du.lastName}`,
            profileImage: du.profileImage,
            department: du.department,
            bio: du.bio,
            isOnline: du.isOnline,
          },
          mutualFriendsCount: 0,
          reason: 'Same department',
          score: 8, // Fixed score for department matches
        });
      }
    }

    // Sort by score
    suggestions.sort((a, b) => b.score - a.score);

    return suggestions.slice(0, limit);
  }

  // ─────────────────────────────────────────────────────────────
  // BF5 – Follow Request Management
  // ─────────────────────────────────────────────────────────────

  /**
   * Send a follow request
   */
  async sendFollowRequest(
    followerId: number,
    followingId: number,
  ): Promise<FollowResponseDto> {
    if (followerId === followingId) {
      throw new BadRequestException("You cannot follow yourself");
    }

    // Check if target user exists
    const targetUser = await this.userRepository.findOne({
      where: { id: followingId },
    });

    if (!targetUser) {
      throw new NotFoundException('User not found');
    }

    // Check for existing relationship
    const existingFollow = await this.followRepository.findOne({
      where: { follower: { id: followerId }, following: { id: followingId } },
    });

    if (existingFollow) {
      if (existingFollow.status === FollowStatus.ACCEPTED) {
        throw new ConflictException('You are already following this user');
      }
      if (existingFollow.status === FollowStatus.PENDING) {
        throw new ConflictException('A follow request is already pending');
      }
      // If rejected, allow to send again
      existingFollow.status = FollowStatus.PENDING;
      await this.followRepository.save(existingFollow);
      
      return {
        success: true,
        message: 'Follow request sent successfully',
        status: FollowStatus.PENDING,
      };
    }

    // Create new follow request
    const follow = this.followRepository.create({
      follower: { id: followerId },
      following: { id: followingId },
      status: FollowStatus.PENDING,
    });

    await this.followRepository.save(follow);

    // Notify the target user
    const follower = await this.userRepository.findOne({
      where: { id: followerId },
    });
    
    if (follower && targetUser.emailOnNewFollower) {
      await this.notificationService.createAndNotify(
        NotificationType.NEW_FOLLOWER,
        followingId,
        follower,
        `${follower.firstName} ${follower.lastName} wants to follow you`,
        { followerId: follower.id },
      );
    }

    return {
      success: true,
      message: 'Follow request sent successfully',
      status: FollowStatus.PENDING,
    };
  }

  /**
   * Accept a follow request
   */
  async acceptFollowRequest(
    userId: number,
    requesterId: number,
  ): Promise<FollowResponseDto> {
    const follow = await this.followRepository.findOne({
      where: {
        follower: { id: requesterId },
        following: { id: userId },
        status: FollowStatus.PENDING,
      },
      relations: ['follower', 'following'],
    });

    if (!follow) {
      throw new NotFoundException('Follow request not found');
    }

    follow.status = FollowStatus.ACCEPTED;
    await this.followRepository.save(follow);

    // Notify the requester
    const following = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (following) {
      await this.notificationService.createAndNotify(
        NotificationType.NEW_FOLLOWER,
        requesterId,
        following,
        `${following.firstName} ${following.lastName} accepted your follow request`,
        { followingId: userId },
      );
    }

    return {
      success: true,
      message: 'Follow request accepted',
      status: FollowStatus.ACCEPTED,
    };
  }

  /**
   * Reject a follow request
   */
  async rejectFollowRequest(
    userId: number,
    requesterId: number,
  ): Promise<FollowResponseDto> {
    const follow = await this.followRepository.findOne({
      where: {
        follower: { id: requesterId },
        following: { id: userId },
        status: FollowStatus.PENDING,
      },
    });

    if (!follow) {
      throw new NotFoundException('Follow request not found');
    }

    follow.status = FollowStatus.REJECTED;
    await this.followRepository.save(follow);

    return {
      success: true,
      message: 'Follow request rejected',
      status: FollowStatus.REJECTED,
    };
  }

  /**
   * Cancel a sent follow request
   */
  async cancelFollowRequest(
    followerId: number,
    followingId: number,
  ): Promise<{ success: boolean; message: string }> {
    const follow = await this.followRepository.findOne({
      where: {
        follower: { id: followerId },
        following: { id: followingId },
        status: FollowStatus.PENDING,
      },
    });

    if (!follow) {
      throw new NotFoundException('Pending follow request not found');
    }

    await this.followRepository.remove(follow);

    return {
      success: true,
      message: 'Follow request cancelled',
    };
  }

  /**
   * Get pending follow requests for the current user
   */
  async getPendingRequests(userId: number): Promise<FollowRequestDto[]> {
    const requests = await this.followRepository.find({
      where: {
        following: { id: userId },
        status: FollowStatus.PENDING,
      },
      relations: ['follower'],
      order: { createdAt: 'DESC' },
    });

    return requests.map(r => ({
      id: r.id,
      requester: this.toUserBrief(r.follower),
      status: r.status,
      createdAt: r.createdAt,
    }));
  }

  /**
   * Get sent follow requests
   */
  async getSentRequests(userId: number): Promise<FollowRequestDto[]> {
    const requests = await this.followRepository.find({
      where: {
        follower: { id: userId },
        status: FollowStatus.PENDING,
      },
      relations: ['following'],
      order: { createdAt: 'DESC' },
    });

    return requests.map(r => ({
      id: r.id,
      requester: this.toUserBrief(r.following),
      status: r.status,
      createdAt: r.createdAt,
    }));
  }

  // ─────────────────────────────────────────────────────────────
  // BF6 – Friends List
  // ─────────────────────────────────────────────────────────────

  /**
   * Get user's friends (mutual follows)
   */
  async getFriends(userId: number): Promise<FollowRelationshipDto[]> {
    // Get accepted followers (people who follow the user)
    const followers = await this.followRepository.find({
      where: {
        following: { id: userId },
        status: FollowStatus.ACCEPTED,
      },
      relations: ['follower'],
    });

    // Get accepted following (people the user follows)
    const following = await this.followRepository.find({
      where: {
        follower: { id: userId },
        status: FollowStatus.ACCEPTED,
      },
      relations: ['following'],
    });

    const followingIds = new Set(following.map(f => f.following.id));

    // Friends are mutual follows (both follow each other)
    const friends: FollowRelationshipDto[] = [];
    for (const f of followers) {
      if (followingIds.has(f.follower.id)) {
        friends.push({
          id: f.id,
          user: this.toUserBrief(f.follower),
          followedAt: f.createdAt,
          isOnline: f.follower.isOnline,
        });
      }
    }

    // Sort by online status, then by name
    friends.sort((a, b) => {
      if (a.isOnline !== b.isOnline) {
        return a.isOnline ? -1 : 1;
      }
      return a.user.fullName.localeCompare(b.user.fullName);
    });

    return friends;
  }

  /**
   * Get user's followers (people who follow the user)
   */
  async getFollowers(userId: number): Promise<FollowRelationshipDto[]> {
    const followers = await this.followRepository.find({
      where: {
        following: { id: userId },
        status: FollowStatus.ACCEPTED,
      },
      relations: ['follower'],
      order: { createdAt: 'DESC' },
    });

    return followers.map(f => ({
      id: f.id,
      user: this.toUserBrief(f.follower),
      followedAt: f.createdAt,
      isOnline: f.follower.isOnline,
    }));
  }

  /**
   * Get users that the current user is following
   */
  async getFollowing(userId: number): Promise<FollowRelationshipDto[]> {
    const following = await this.followRepository.find({
      where: {
        follower: { id: userId },
        status: FollowStatus.ACCEPTED,
      },
      relations: ['following'],
      order: { createdAt: 'DESC' },
    });

    return following.map(f => ({
      id: f.id,
      user: this.toUserBrief(f.following),
      followedAt: f.createdAt,
      isOnline: f.following.isOnline,
    }));
  }

  /**
   * Unfollow a user
   */
  async unfollow(
    followerId: number,
    followingId: number,
  ): Promise<{ success: boolean; message: string }> {
    const follow = await this.followRepository.findOne({
      where: {
        follower: { id: followerId },
        following: { id: followingId },
      },
    });

    if (!follow) {
      throw new NotFoundException('Follow relationship not found');
    }

    await this.followRepository.remove(follow);

    return {
      success: true,
      message: 'Successfully unfollowed user',
    };
  }

  /**
   * Remove a follower
   */
  async removeFollower(
    userId: number,
    followerId: number,
  ): Promise<{ success: boolean; message: string }> {
    const follow = await this.followRepository.findOne({
      where: {
        follower: { id: followerId },
        following: { id: userId },
      },
    });

    if (!follow) {
      throw new NotFoundException('Follower relationship not found');
    }

    await this.followRepository.remove(follow);

    return {
      success: true,
      message: 'Follower removed successfully',
    };
  }

  /**
   * Get follow stats for a user
   */
  async getFollowStats(userId: number): Promise<FollowStatsDto> {
    const [followersCount, followingCount, pendingCount] = await Promise.all([
      this.followRepository.count({
        where: { following: { id: userId }, status: FollowStatus.ACCEPTED },
      }),
      this.followRepository.count({
        where: { follower: { id: userId }, status: FollowStatus.ACCEPTED },
      }),
      this.followRepository.count({
        where: { following: { id: userId }, status: FollowStatus.PENDING },
      }),
    ]);

    // Count mutual friends (friends)
    const followers = await this.followRepository.find({
      where: { following: { id: userId }, status: FollowStatus.ACCEPTED },
      relations: ['follower'],
    });

    const followingIds = await this.followRepository.find({
      where: { follower: { id: userId }, status: FollowStatus.ACCEPTED },
      select: ['following'],
    });

    const followingIdSet = new Set(followingIds.map(f => f.following?.id).filter(Boolean));
    
    let friendsCount = 0;
    for (const f of followers) {
      if (followingIdSet.has(f.follower.id)) {
        friendsCount++;
      }
    }

    return {
      followersCount,
      followingCount,
      friendsCount,
      pendingRequestsCount: pendingCount,
    };
  }

  /**
   * Check if a user is following another user and return the status
   */
  async isFollowing(
    followerId: number,
    followingId: number,
  ): Promise<FollowStatus | null> {
    const follow = await this.followRepository.findOne({
      where: {
        follower: { id: followerId },
        following: { id: followingId },
      },
    });

    if (!follow) {
      return null;
    }

    return follow.status;
  }

  // ─────────────────────────────────────────────────────────────
  // Private Helper Methods
  // ─────────────────────────────────────────────────────────────

  private toUserBrief(user: User): UserBriefDto {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: `${user.firstName} ${user.lastName}`,
      profileImage: user.profileImage,
      department: user.department,
      bio: user.bio,
      isOnline: user.isOnline,
    };
  }

  private async getMutualFriendsCount(
    userId1: number,
    userId2: number,
  ): Promise<number> {
    const result = await this.dataSource.query(
      `
      WITH user1_friends AS (
        SELECT 
          CASE 
            WHEN "followerId" = $1 THEN "followingId"
            ELSE "followerId"
          END as friend_id
        FROM follows
        WHERE ("followerId" = $1 OR "followingId" = $1)
        AND status = 'accepted'
      ),
      user2_friends AS (
        SELECT 
          CASE 
            WHEN "followerId" = $2 THEN "followingId"
            ELSE "followerId"
          END as friend_id
        FROM follows
        WHERE ("followerId" = $2 OR "followingId" = $2)
        AND status = 'accepted'
      )
      SELECT COUNT(*) as mutual_count
      FROM user1_friends u1
      INNER JOIN user2_friends u2 ON u1.friend_id = u2.friend_id
      `,
      [userId1, userId2],
    );

    return parseInt(result[0]?.mutual_count || '0');
  }
}
