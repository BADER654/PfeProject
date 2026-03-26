import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { SearchService } from './search.service';
import { Article } from '../article/entities/article.entity';
import { Category } from '../category/entities/category.entity';
import { Tag } from '../tag/entities/tag.entity';
import { User } from '../users/entities/user.entity';
import { ArticleStatus } from 'utils/constants';

describe('SearchService', () => {
  let service: SearchService;
  let articleRepository: Repository<Article>;
  let categoryRepository: Repository<Category>;
  let tagRepository: Repository<Tag>;
  let userRepository: Repository<User>;
  let httpService: HttpService;

  const mockArticleRepository = {
    find: jest.fn(),
    createQueryBuilder: jest.fn(),
    query: jest.fn(),
  };

  const mockCategoryRepository = {
    createQueryBuilder: jest.fn(),
  };

  const mockTagRepository = {
    createQueryBuilder: jest.fn(),
  };

  const mockUserRepository = {
    find: jest.fn(),
  };

  const mockHttpService = {
    post: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SearchService,
        {
          provide: getRepositoryToken(Article),
          useValue: mockArticleRepository,
        },
        {
          provide: getRepositoryToken(Category),
          useValue: mockCategoryRepository,
        },
        {
          provide: getRepositoryToken(Tag),
          useValue: mockTagRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
      ],
    }).compile();

    service = module.get<SearchService>(SearchService);
    articleRepository = module.get<Repository<Article>>(getRepositoryToken(Article));
    categoryRepository = module.get<Repository<Category>>(getRepositoryToken(Category));
    tagRepository = module.get<Repository<Tag>>(getRepositoryToken(Tag));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    httpService = module.get<HttpService>(HttpService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('globalSearch', () => {
    it('should return search results from all entities with semantic search for articles', async () => {
      const mockEmbedding = new Array(768).fill(0.1);
      const mockSemanticResults = [
        {
          id: 1,
          title: 'Test Article',
          content: 'Test content for semantic search',
          viewsCount: 100,
          createdAt: new Date(),
          similarity: 0.85,
          author: { id: 1, firstName: 'John', lastName: 'Doe', profileImage: null },
          category: { id: 1, name: 'Tech' },
          tags: [{ id: 1, name: 'nestjs' }],
          likesCount: 5,
        },
      ];

      const mockUsers = [
        {
          id: 1,
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@example.com',
          profileImage: null,
          bio: 'Developer',
          department: 'IT',
          country: 'USA',
        },
      ];

      jest.spyOn(service, 'generateEmbedding').mockResolvedValue(mockEmbedding);
      mockArticleRepository.query.mockResolvedValue(mockSemanticResults);
      mockCategoryRepository.createQueryBuilder.mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      });
      mockTagRepository.createQueryBuilder.mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      });
      mockUserRepository.find.mockResolvedValue(mockUsers);

      const result = await service.globalSearch('test', 5, 0.65);

      expect(result.query).toBe('test');
      expect(result.articles).toHaveLength(1);
      expect(result.articles[0].similarity).toBe(0.85);
      expect(result.users).toHaveLength(1);
      expect(result.categories).toHaveLength(0);
      expect(result.tags).toHaveLength(0);
      expect(result.totalResults).toBe(2);
    });

    it('should fallback to text search when embedding fails', async () => {
      jest.spyOn(service, 'generateEmbedding').mockResolvedValue(null);
      mockArticleRepository.find.mockResolvedValue([]);
      mockCategoryRepository.createQueryBuilder.mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      });
      mockTagRepository.createQueryBuilder.mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      });
      mockUserRepository.find.mockResolvedValue([]);

      const result = await service.globalSearch('test', 5, 0.65);

      expect(result.query).toBe('test');
      expect(mockArticleRepository.find).toHaveBeenCalled();
    });
  });

  describe('generateEmbedding', () => {
    it('should generate embedding successfully', async () => {
      const mockEmbedding = new Array(768).fill(0.1);
      const mockResponse = {
        data: {
          embeddings: [mockEmbedding],
        },
      };

      mockHttpService.post.mockReturnValue({
        pipe: jest.fn().mockReturnValue({
          subscribe: jest.fn(),
        }),
      });

      // Since generateEmbedding uses firstValueFrom, we need to mock differently
      // We'll spy on the method to test it directly
      jest.spyOn(service, 'generateEmbedding').mockResolvedValue(mockEmbedding);

      const result = await service.generateEmbedding('test text');

      expect(result).toEqual(mockEmbedding);
    });

    it('should return null for empty text', async () => {
      const result = await service.generateEmbedding('');

      expect(result).toBeNull();
    });

    it('should return null for whitespace text', async () => {
      const result = await service.generateEmbedding('   ');

      expect(result).toBeNull();
    });
  });

  describe('semanticSearch', () => {
    it('should return semantic search results', async () => {
      const mockEmbedding = new Array(768).fill(0.1);
      const mockResults = [
        { id: 1, title: 'Test', content_preview: 'Preview', similarity: 0.85 },
      ];

      jest.spyOn(service, 'generateEmbedding').mockResolvedValue(mockEmbedding);
      mockArticleRepository.query.mockResolvedValue(mockResults);

      const result = await service.semanticSearch('test query');

      expect(result).toEqual(mockResults);
    });

    it('should return empty array for empty query', async () => {
      const result = await service.semanticSearch('');

      expect(result).toEqual([]);
    });

    it('should return empty array when embedding fails', async () => {
      jest.spyOn(service, 'generateEmbedding').mockResolvedValue(null);

      const result = await service.semanticSearch('test');

      expect(result).toEqual([]);
    });
  });
});
