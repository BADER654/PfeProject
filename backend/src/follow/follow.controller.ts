// src/follow/follow.controller.ts
import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FollowService } from './follow.service';
import { AuthGuard } from 'src/users/guards/auth.guard';
import { CurrentPayload } from 'src/users/decorators/current-payload.decorator';
import type { JwtPayloadType } from 'utils/types';
import {
  UserSearchResultDto,
  FriendSuggestionDto,
  FollowRequestDto,
  FollowRelationshipDto,
  FollowStatsDto,
  FollowResponseDto,
} from './dto/follow.dto';
import { FollowStatus } from 'utils/constants';

@Controller('api/follow')
@UseGuards(AuthGuard)
export class FollowController {
  constructor(private readonly followService: FollowService) {}

  // ─────────────────────────────────────────────────────────────
  // BF4 – User Search
  // ─────────────────────────────────────────────────────────────

  /**
   * Search users by name
   * GET /follow/search?query=John&limit=10
   */
  @Get('search')
  @UseGuards(AuthGuard)
  async searchUsers(
    @Query('query') query: string,
    @Query('limit') limit: string,
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<UserSearchResultDto[]> {
    return this.followService.searchUsers(
      query,
      payload.sub,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  /**
   * Get friend suggestions
   * GET /follow/suggestions?limit=10
   */
  @Get('suggestions')
  @UseGuards(AuthGuard)
  async getFriendSuggestions(
    @Query('limit') limit: string,
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<FriendSuggestionDto[]> {
    return this.followService.getFriendSuggestions(
      payload.sub,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  // ─────────────────────────────────────────────────────────────
  // BF5 – Follow Request Management
  // ─────────────────────────────────────────────────────────────

  /**
   * Send a follow request
   * POST /follow/request/:userId
   */
  @Post('request/:userId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  async sendFollowRequest(
    @Param('userId', ParseIntPipe) userId: number,
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<FollowResponseDto> {
    return this.followService.sendFollowRequest(payload.sub, userId);
  }

  /**
   * Accept a follow request
   * POST /follow/accept/:requesterId
   */
  @Post('accept/:requesterId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  async acceptFollowRequest(
    @Param('requesterId', ParseIntPipe) requesterId: number,
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<FollowResponseDto> {
    return this.followService.acceptFollowRequest(payload.sub, requesterId);
  }

  /**
   * Reject a follow request
   * POST /follow/reject/:requesterId
   */
  @Post('reject/:requesterId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  async rejectFollowRequest(
    @Param('requesterId', ParseIntPipe) requesterId: number,
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<FollowResponseDto> {
    return this.followService.rejectFollowRequest(payload.sub, requesterId);
  }

  /**
   * Cancel a sent follow request
   * DELETE /follow/cancel/:userId
   */
  @Delete('cancel/:userId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  async cancelFollowRequest(
    @Param('userId', ParseIntPipe) userId: number,
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<{ success: boolean; message: string }> {
    return this.followService.cancelFollowRequest(payload.sub, userId);
  }

  /**
   * Get pending follow requests (received)
   * GET /follow/requests/pending
   */
  @Get('requests/pending')
  @UseGuards(AuthGuard)
  async getPendingRequests(
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<FollowRequestDto[]> {
    return this.followService.getPendingRequests(payload.sub);
  }

  /**
   * Get sent follow requests
   * GET /follow/requests/sent
   */
  @Get('requests/sent')
  @UseGuards(AuthGuard)
  async getSentRequests(
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<FollowRequestDto[]> {
    return this.followService.getSentRequests(payload.sub);
  }

  // ─────────────────────────────────────────────────────────────
  // BF6 – Friends List
  // ─────────────────────────────────────────────────────────────

  /**
   * Get user's friends (mutual follows)
   * GET /follow/friends
   */
  @Get('friends')
  @UseGuards(AuthGuard)
  async getFriends(
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<FollowRelationshipDto[]> {
    return this.followService.getFriends(payload.sub);
  }

  /**
   * Get user's friends for a specific user
   * GET /follow/friends/:userId
   */
  @Get('friends/:userId')
  @UseGuards(AuthGuard)
  async getUserFriends(
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<FollowRelationshipDto[]> {
    return this.followService.getFriends(userId);
  }

  /**
   * Get user's followers
   * GET /follow/followers
   */
  @Get('followers')
  @UseGuards(AuthGuard)
  async getFollowers(
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<FollowRelationshipDto[]> {
    return this.followService.getFollowers(payload.sub);
  }

  /**
   * Get user's followers for a specific user
   * GET /follow/followers/:userId
   */
  @Get('followers/:userId')
  @UseGuards(AuthGuard)
  async getUserFollowers(
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<FollowRelationshipDto[]> {
    return this.followService.getFollowers(userId);
  }

  /**
   * Get users that the current user is following
   * GET /follow/following
   */
  @Get('following')
  @UseGuards(AuthGuard)
  async getFollowing(
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<FollowRelationshipDto[]> {
    return this.followService.getFollowing(payload.sub);
  }

  /**
   * Get users that a specific user is following
   * GET /follow/following/:userId
   */
  @Get('following/:userId')
  @UseGuards(AuthGuard)
  async getUserFollowing(
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<FollowRelationshipDto[]> {
    return this.followService.getFollowing(userId);
  }

  /**
   * Unfollow a user
   * DELETE /follow/unfollow/:userId
   */
  @Delete('unfollow/:userId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  async unfollow(
    @Param('userId', ParseIntPipe) userId: number,
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<{ success: boolean; message: string }> {
    return this.followService.unfollow(payload.sub, userId);
  }

  /**
   * Remove a follower
   * DELETE /follow/follower/:followerId
   */
  @Delete('follower/:followerId')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async removeFollower(
    @Param('followerId', ParseIntPipe) followerId: number,
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<{ success: boolean; message: string }> {
    return this.followService.removeFollower(payload.sub, followerId);
  }

  // ─────────────────────────────────────────────────────────────
  // Stats & Status
  // ─────────────────────────────────────────────────────────────

  /**
   * Get follow stats for the current user
   * GET /follow/stats
   */
  @Get('stats')
  @UseGuards(AuthGuard)
  async getFollowStats(
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<FollowStatsDto> {
    return this.followService.getFollowStats(payload.sub);
  }

  /**
   * Get follow stats for a specific user
   * GET /follow/stats/:userId
   */
  @Get('stats/:userId')
  @UseGuards(AuthGuard)
  async getUserFollowStats(
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<FollowStatsDto> {
    return this.followService.getFollowStats(userId);
  }

  /**
   * Check if following a specific user
   * GET /follow/status/:userId
   */
  @Get('status/:userId')
  @UseGuards(AuthGuard)
  async isFollowing(
    @Param('userId', ParseIntPipe) userId: number,
    @CurrentPayload() payload: JwtPayloadType,
  ): Promise<{ isFollowing: boolean; status?: FollowStatus | null }> {
    const status = await this.followService.isFollowing(payload.sub, userId);
    return { 
      isFollowing: status === FollowStatus.ACCEPTED,
      status 
    };
  }
}
