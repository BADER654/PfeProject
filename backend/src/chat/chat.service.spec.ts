import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChatService } from './chat.service';
import { ChatMessage } from './entities/chat-message.entity';
import { User } from 'src/users/entities/user.entity';
import { FollowService } from 'src/follow/follow.service';
import { MediaService } from 'src/media/media.service';

describe('ChatService', () => {
  let service: ChatService;
  let chatMessageRepository: Repository<ChatMessage>;
  let userRepository: Repository<User>;
  let followService: FollowService;
  let mediaService: MediaService;

  const mockChatMessageRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findAndCount: jest.fn(),
    find: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockFollowService = {
    isFollowing: jest.fn(),
  };

  const mockMediaService = {
    getMediaTypeFromMimeType: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: getRepositoryToken(ChatMessage),
          useValue: mockChatMessageRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: FollowService,
          useValue: mockFollowService,
        },
        {
          provide: MediaService,
          useValue: mockMediaService,
        },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
    chatMessageRepository = module.get<Repository<ChatMessage>>(getRepositoryToken(ChatMessage));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    followService = module.get<FollowService>(FollowService);
    mediaService = module.get<MediaService>(MediaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateConversationId', () => {
    it('should generate consistent conversation ID regardless of order', () => {
      const conv1 = service.generateConversationId(1, 2);
      const conv2 = service.generateConversationId(2, 1);
      
      expect(conv1).toBe('1_2');
      expect(conv2).toBe('1_2');
      expect(conv1).toBe(conv2);
    });
  });

  describe('canUsersChat', () => {
    it('should return true if users are connected (mutual follows)', async () => {
      mockFollowService.isFollowing.mockResolvedValue(true);

      const result = await service.canUsersChat(1, 2);

      expect(result).toBe(true);
      expect(mockFollowService.isFollowing).toHaveBeenCalledTimes(2);
    });

    it('should return false if users are not connected', async () => {
      mockFollowService.isFollowing.mockResolvedValue(false);

      const result = await service.canUsersChat(1, 2);

      expect(result).toBe(false);
    });
  });

  describe('sendMessage', () => {
    it('should send a message successfully when users are connected', async () => {
      const sendMessageDto = { content: 'Hello!', type: 'text' };
      const mockMessage = {
        id: 1,
        content: 'Hello!',
        type: 'text',
        sender: { id: 1 },
        receiver: { id: 2 },
        isRead: false,
        createdAt: new Date(),
      };

      mockFollowService.isFollowing.mockResolvedValue(true);
      mockChatMessageRepository.create.mockReturnValue(mockMessage);
      mockChatMessageRepository.save.mockResolvedValue(mockMessage);

      const result = await service.sendMessage(1, 2, sendMessageDto);

      expect(result).toEqual(mockMessage);
      expect(mockChatMessageRepository.create).toHaveBeenCalled();
      expect(mockChatMessageRepository.save).toHaveBeenCalled();
    });

    it('should throw ForbiddenException when users are not connected', async () => {
      const sendMessageDto = { content: 'Hello!' };
      mockFollowService.isFollowing.mockResolvedValue(false);

      await expect(service.sendMessage(1, 2, sendMessageDto))
        .rejects.toThrow('You can only send messages to connected users');
    });
  });
});
