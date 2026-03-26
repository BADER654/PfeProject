import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Between } from 'typeorm';
import { ChatMessage, MessageType } from './entities/chat-message.entity';
import { User } from 'src/users/entities/user.entity';
import { FollowService } from 'src/follow/follow.service';
import { FollowStatus } from 'utils/constants';
import { MediaService } from 'src/media/media.service';
import { SendMessageDto } from './dto/chat.dto';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(ChatMessage)
    private readonly chatMessageRepository: Repository<ChatMessage>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly followService: FollowService,
    private readonly mediaService: MediaService,
  ) {}

  /**
   * Generate a unique conversation ID between two users
   */
  generateConversationId(userId1: number, userId2: number): string {
    return [userId1, userId2].sort((a, b) => a - b).join('_');
  }

  /**
   * Check if users can chat (must be friends/connected)
   */
  async canUsersChat(senderId: number, receiverId: number): Promise<boolean> {
    // Users must be connected (ACCEPTED follow relationship)
    const isFollowing = await this.followService.isFollowing(senderId, receiverId);
    const isFollowedBy = await this.followService.isFollowing(receiverId, senderId);
    
    // Both must follow each other (friends) - check if both are ACCEPTED
    return (
      isFollowing === FollowStatus.ACCEPTED &&
      isFollowedBy === FollowStatus.ACCEPTED
    );
  }

  /**
   * Send a text message
   */
  async sendMessage(
    senderId: number,
    receiverId: number,
    sendMessageDto: SendMessageDto,
  ): Promise<ChatMessage> {
    // Verify users are connected
    const canChat = await this.canUsersChat(senderId, receiverId);
    if (!canChat) {
      throw new ForbiddenException('You can only send messages to connected users');
    }

    // Validate content
    if (!sendMessageDto.content || sendMessageDto.content.trim().length === 0) {
      throw new BadRequestException('Message content cannot be empty');
    }

    // Create message
    const message = this.chatMessageRepository.create({
      sender: { id: senderId },
      receiver: { id: receiverId },
      content: sendMessageDto.content.trim(),
      type: sendMessageDto.type || MessageType.TEXT,
      filename: sendMessageDto.filename,
      mimetype: sendMessageDto.mimetype,
      isRead: false,
      conversationId: this.generateConversationId(senderId, receiverId),
    });

    return await this.chatMessageRepository.save(message);
  }

  /**
   * Send a file/image message
   */
  async sendFileMessage(
    senderId: number,
    receiverId: number,
    fileUrl: string,
    filename: string,
    mimetype: string,
  ): Promise<ChatMessage> {
    const type = mimetype.startsWith('image/') ? MessageType.IMAGE : MessageType.FILE;

    return this.sendMessage(senderId, receiverId, {
      content: fileUrl,
      type,
      filename,
      mimetype,
    });
  }

  /**
   * Get conversation history between two users
   */
  async getConversationHistory(
    userId1: number,
    userId2: number,
    page: number = 1,
    limit: number = 20,
  ): Promise<{ messages: ChatMessage[]; total: number }> {
    const conversationId = this.generateConversationId(userId1, userId2);
    const skip = (page - 1) * limit;

    const [messages, total] = await this.chatMessageRepository.findAndCount({
      where: {
        conversationId,
      },
      relations: ['sender', 'receiver'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip,
    });

    return {
      messages: messages.reverse(), // Return in chronological order
      total,
    };
  }

  /**
   * Get all conversations for a user
   */
  async getUserConversations(userId: number): Promise<any[]> {
    // Get all messages involving this user
    const messages = await this.chatMessageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.sender', 'sender')
      .leftJoinAndSelect('message.receiver', 'receiver')
      .where('message.senderId = :userId OR message.receiverId = :userId', { userId })
      .orderBy('message.createdAt', 'DESC')
      .getMany();

    // Group by conversation
    const conversationMap = new Map<string, any>();

    for (const msg of messages) {
      const otherUserId = msg.sender.id === userId ? msg.receiver.id : msg.sender.id;
      const convId = this.generateConversationId(userId, otherUserId);

      if (!conversationMap.has(convId)) {
        conversationMap.set(convId, {
          conversationId: convId,
          participant: {
            id: otherUserId,
            firstName: msg.sender.id === otherUserId ? msg.sender.firstName : msg.receiver.firstName,
            lastName: msg.sender.id === otherUserId ? msg.sender.lastName : msg.receiver.lastName,
            profileImage: msg.sender.id === otherUserId ? msg.sender.profileImage : msg.receiver.profileImage,
            isOnline: msg.sender.id === otherUserId ? msg.sender.isOnline : msg.receiver.isOnline,
          },
          lastMessage: null,
          unreadCount: 0,
        });
      }

      const conv = conversationMap.get(convId);
      
      // Update last message
      if (!conv.lastMessage || new Date(msg.createdAt) > new Date(conv.lastMessage.createdAt)) {
        conv.lastMessage = {
          id: msg.id,
          content: msg.content,
          type: msg.type,
          senderId: msg.sender.id,
          createdAt: msg.createdAt,
          isRead: msg.isRead,
        };
      }

      // Count unread messages
      if (msg.sender.id !== userId && !msg.isRead) {
        conv.unreadCount++;
      }
    }

    return Array.from(conversationMap.values()).sort((a, b) => {
      const aTime = a.lastMessage?.createdAt?.getTime() || 0;
      const bTime = b.lastMessage?.createdAt?.getTime() || 0;
      return bTime - aTime;
    });
  }

  /**
   * Mark messages as read
   */
  async markMessagesAsRead(
    userId: number,
    conversationId: string,
  ): Promise<number> {
    const result = await this.chatMessageRepository.update(
      {
        receiver: { id: userId },
        conversationId,
        isRead: false,
      },
      { isRead: true },
    );

    return result.affected || 0;
  }

  /**
   * Delete a message
   */
  async deleteMessage(messageId: number, userId: number): Promise<void> {
    const message = await this.chatMessageRepository.findOne({
      where: { id: messageId },
      relations: ['sender', 'receiver'],
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Only sender can delete their own message
    if (message.sender.id !== userId) {
      throw new ForbiddenException('You can only delete your own messages');
    }

    await this.chatMessageRepository.remove(message);
  }

  /**
   * Get unread message count for a conversation
   */
  async getUnreadCount(userId: number, conversationId: string): Promise<number> {
    return await this.chatMessageRepository.count({
      where: {
        receiver: { id: userId },
        conversationId,
        isRead: false,
      },
    });
  }
}
