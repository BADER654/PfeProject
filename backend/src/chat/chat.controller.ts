import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ChatService } from './chat.service';
import { AuthGuard } from 'src/users/guards/auth.guard';
import { CurrentPayload } from 'src/users/decorators/current-payload.decorator';
import type { JwtPayloadType } from 'utils/types';
import { SendMessageDto, GetMessagesDto } from './dto/chat.dto';

// Multer configuration for chat files
const multerConfig = {
  storage: diskStorage({
    destination: './uploads/chat',
    filename: (req, file, cb) => {
      const randomName = Array(32).fill(null).map(() => (Math.round(Math.random() * 16)).toString(16)).join('');
      cb(null, `${randomName}${extname(file.originalname)}`);
    },
  }),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
};

@Controller('api/chat')
@UseGuards(AuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  /**
   * Send a text message
   * POST /chat/messages/:receiverId
   */
  @Post('messages/:receiverId')
  @HttpCode(HttpStatus.CREATED)
  async sendMessage(
    @Param('receiverId', ParseIntPipe) receiverId: number,
    @Body() sendMessageDto: SendMessageDto,
    @CurrentPayload() payload: JwtPayloadType,
  ) {
    const message = await this.chatService.sendMessage(
      payload.sub,
      receiverId,
      sendMessageDto,
    );

    return {
      success: true,
      message: {
        id: message.id,
        content: message.content,
        type: message.type,
        senderId: message.sender.id,
        receiverId: message.receiver.id,
        isRead: message.isRead,
        createdAt: message.createdAt,
      },
    };
  }

  /**
   * Send a file/image message
   * POST /chat/files/:receiverId
   */
  @Post('files/:receiverId')
  @UseInterceptors(FileInterceptor('file', multerConfig))
  @HttpCode(HttpStatus.CREATED)
  async sendFileMessage(
    @Param('receiverId', ParseIntPipe) receiverId: number,
    @UploadedFile() file: Express.Multer.File,
    @CurrentPayload() payload: JwtPayloadType,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    const fileUrl = `${process.env.APP_URL || 'http://localhost:3000'}/uploads/chat/${file.filename}`;

    const message = await this.chatService.sendFileMessage(
      payload.sub,
      receiverId,
      fileUrl,
      file.originalname,
      file.mimetype,
    );

    return {
      success: true,
      message: {
        id: message.id,
        content: message.content,
        type: message.type,
        filename: message.filename,
        mimetype: message.mimetype,
        senderId: message.sender.id,
        receiverId: message.receiver.id,
        isRead: message.isRead,
        createdAt: message.createdAt,
      },
    };
  }

  /**
   * Get conversation history with a user
   * GET /chat/history/:userId?page=1&limit=20
   */
  @Get('history/:userId')
  async getConversationHistory(
    @Param('userId', ParseIntPipe) userId: number,
    @Query() query: GetMessagesDto,
    @CurrentPayload() payload: JwtPayloadType,
  ) {
    const result = await this.chatService.getConversationHistory(
      payload.sub,
      userId,
      query.page,
      query.limit,
    );

    return {
      success: true,
      conversationId: this.chatService.generateConversationId(payload.sub, userId),
      messages: result.messages.map((msg) => ({
        id: msg.id,
        content: msg.content,
        type: msg.type,
        filename: msg.filename,
        mimetype: msg.mimetype,
        senderId: msg.sender.id,
        receiverId: msg.receiver.id,
        isRead: msg.isRead,
        createdAt: msg.createdAt,
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total: result.total,
      },
    };
  }

  /**
   * Get all conversations for current user
   * GET /chat/conversations
   */
  @Get('conversations')
  async getUserConversations(@CurrentPayload() payload: JwtPayloadType) {
    const conversations = await this.chatService.getUserConversations(payload.sub);

    return {
      success: true,
      count: conversations.length,
      conversations: conversations.map((conv) => ({
        conversationId: conv.conversationId,
        otherUser: conv.otherUser,
        lastMessage: conv.lastMessage,
        unreadCount: conv.unreadCount,
      })),
    };
  }

  /**
   * Mark messages as read
   * POST /chat/read/:conversationId
   */
  @Post('read/:conversationId')
  @HttpCode(HttpStatus.OK)
  async markMessagesAsRead(
    @Param('conversationId') conversationId: string,
    @CurrentPayload() payload: JwtPayloadType,
  ) {
    const count = await this.chatService.markMessagesAsRead(
      payload.sub,
      conversationId,
    );

    return {
      success: true,
      markedAsRead: count,
    };
  }

  /**
   * Delete a message
   * DELETE /chat/messages/:messageId
   */
  @Delete('messages/:messageId')
  @HttpCode(HttpStatus.OK)
  async deleteMessage(
    @Param('messageId', ParseIntPipe) messageId: number,
    @CurrentPayload() payload: JwtPayloadType,
  ) {
    await this.chatService.deleteMessage(messageId, payload.sub);

    return {
      success: true,
      message: 'Message deleted successfully',
    };
  }

  /**
   * Get unread message count
   * GET /chat/unread/:conversationId
   */
  @Get('unread/:conversationId')
  async getUnreadCount(
    @Param('conversationId') conversationId: string,
    @CurrentPayload() payload: JwtPayloadType,
  ) {
    const count = await this.chatService.getUnreadCount(
      payload.sub,
      conversationId,
    );

    return {
      success: true,
      unreadCount: count,
    };
  }
}
