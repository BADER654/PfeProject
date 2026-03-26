import { Test, TestingModule } from '@nestjs/testing';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';
import { AuthGuard } from '../users/guards/auth.guard';

describe('SearchController', () => {
  let controller: SearchController;
  let service: any;

  const mockAuthGuard = { canActivate: jest.fn(() => true) };

  beforeEach(async () => {
    const mockSearchService = {
      globalSearch: jest.fn(),
      searchArticlesOnly: jest.fn(),
      searchCategoriesOnly: jest.fn(),
      searchTagsOnly: jest.fn(),
      searchUsersOnly: jest.fn(),
      generateEmbedding: jest.fn(),
      semanticSearch: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SearchController],
      providers: [
        { provide: SearchService, useValue: mockSearchService },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue(mockAuthGuard)
      .compile();

    controller = module.get<SearchController>(SearchController);
    service = module.get(SearchService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('globalSearch', () => {
    it('should perform global search', async () => {
      const mockResult = {
        query: 'test',
        articles: [{ id: 1, title: 'Test Article' }],
        categories: [],
        tags: [],
        users: [],
        totalResults: 1,
      };
      service.globalSearch.mockResolvedValue(mockResult);

      const result = await controller.globalSearch({ query: 'test' } as any);

      expect(result).toEqual(mockResult);
      expect(service.globalSearch).toHaveBeenCalledWith('test', 5, 0.65);
    });
  });

  describe('searchArticles', () => {
    it('should search articles only', async () => {
      const mockArticles = [{ id: 1, title: 'Test Article' }];
      service.searchArticlesOnly.mockResolvedValue(mockArticles);

      const result = await controller.searchArticles({ query: 'test', limit: 10 } as any);

      expect(result.articles).toEqual(mockArticles);
      expect(service.searchArticlesOnly).toHaveBeenCalledWith('test', 10, 0.65);
    });
  });

  describe('searchCategories', () => {
    it('should search categories only', async () => {
      const mockCategories = [{ id: 1, name: 'Tech' }];
      service.searchCategoriesOnly.mockResolvedValue(mockCategories);

      const result = await controller.searchCategories({ query: 'tech' } as any);

      expect(result.categories).toEqual(mockCategories);
    });
  });

  describe('searchTags', () => {
    it('should search tags only', async () => {
      const mockTags = [{ id: 1, name: 'nestjs' }];
      service.searchTagsOnly.mockResolvedValue(mockTags);

      const result = await controller.searchTags({ query: 'nestjs' } as any);

      expect(result.tags).toEqual(mockTags);
    });
  });

  describe('searchUsers', () => {
    it('should search users only', async () => {
      const mockUsers = [{ id: 1, firstName: 'John' }];
      service.searchUsersOnly.mockResolvedValue(mockUsers);

      const result = await controller.searchUsers({ query: 'john' } as any);

      expect(result.users).toEqual(mockUsers);
    });
  });
});
