// src/app/(admin)/(others-pages)/home/page.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import ArticleCard from '@/components/article/ArticleCard';
import TrendingArticles from '@/components/article/Trendingarticles';
import TopContributors from '@/components/users/Topcontributors';
import { FileText, Loader2 } from 'lucide-react';
import CreateArticleModal from '@/components/modals/CreateArticleModal';
import { useSearchParams } from 'next/navigation';
import { getToken, getCurrentUserId, isAuthenticated } from '../../../../../../services/auth.service';
import { articleService } from '../../../../../../services/article.service';

interface ArticleStats {
  likes: number;
  comments: number;
  views: number;
}

interface ArticleAuthor {
  id: number;
  name: string;
  initials: string;
  department: string;
  avatar?: string;
}

interface ArticleCategory {
  id: number;
  name: string;
  slug: string;
}

interface Article {
  id: string;
  title: string;
  description: string;
  content: string;
  author: ArticleAuthor;
  category: ArticleCategory;
  tags: string[];
  isFeatured?: boolean;
  publishedAt: string;
  updatedAt?: string;
  status: 'draft' | 'published' | 'pending';
  stats: ArticleStats;
  isLiked?: boolean;
  isBookmarked?: boolean;
}

export default function HomePage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | undefined>();
  const [isCreateModalOpen, setCreateModalOpen] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<string | undefined>();
  
  const searchParams = useSearchParams();
  const articleIdFromUrl = searchParams.get('article');
  const articleRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  // Scroll to article specified in URL
  useEffect(() => {
    if (!loading && articles.length > 0 && articleIdFromUrl) {
      setTimeout(() => {
        const articleElement = articleRefs.current[articleIdFromUrl];
        if (articleElement) {
          articleElement.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
          articleElement.classList.add('highlight-article');
          setTimeout(() => {
            articleElement.classList.remove('highlight-article');
          }, 2000);
        }
      }, 500);
    }
  }, [loading, articles, articleIdFromUrl]);

  // Initialize user data and fetch articles
  useEffect(() => {
    const userId = getCurrentUserId();
    if (userId) {
      setCurrentUserId(userId);
    }
    fetchArticles();
  }, []);

  const fetchArticles = async () => {
  try {
    setLoading(true);
    const data = await articleService.findAll();
    
    // Transform API response to match component format
    const transformedArticles: Article[] = data
      .filter((article: any) => article.status === 'published')
      .map((article: any) => ({
        id: article.id.toString(),
        title: article.title,
        description: article.description || article.content?.substring(0, 200) || '',
        content: article.content,
        author: {
          id: article.author?.id,
          name: article.author?.name?.trim() || 'Unknown',
          initials: article.author?.initials?.toUpperCase() || 'U',
          department: article.author?.department || '',
          avatar: article.author.profileImage,
        },
        category: {
          id: article.category?.id,
          name: article.category?.name || 'Uncategorized',
          slug: article.category?.slug || 'uncategorized',
        },
        tags: article.tags?.map((t: any) => t.name || t) || [],
        publishedAt: article.createdAt,
        updatedAt: article.updatedAt,
        status: article.status,
        stats: {
          // ✅ Utiliser article.stats?.likes au lieu de article.likes?.length
          likes: article.stats?.likes || 0,
          comments: article.stats?.comments || 0,
          views: article.stats?.views || 0,
        },
        isLiked: article.isLiked || false,
        isBookmarked: article.isBookmarked || false,
      }));
    
    console.log('✅ Articles transformés:', transformedArticles); // Debug
    setArticles(transformedArticles);
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    console.error('❌ Erreur:', err);
  } finally {
    setLoading(false);
  }
};


  const handleCloseModal = () => {
    setCreateModalOpen(false);
    setEditingArticleId(undefined);
  };

  const handleArticleSuccess = () => {
    fetchArticles();
  };

  const handleLike = async (id: string) => {
    try {
      if (!isAuthenticated()) {
        alert('Veuillez vous connecter pour liker un article');
        return;
      }

      const result = await articleService.toggleLike(parseInt(id));
      
      setArticles(prev => prev.map(article => {
        if (article.id === id) {
          return { 
            ...article, 
            isLiked: result.article.isLiked,
            stats: { ...article.stats, likes: result.article.likesCount }
          };
        }
        return article;
      }));
    } catch (err) {
      console.error('❌ Erreur lors du like:', err);
    }
  };

  const handleBookmark = async (id: string) => {
    try {
      if (!isAuthenticated()) {
        alert('Veuillez vous connecter pour sauvegarder un article');
        return;
      }

      const result = await articleService.toggleBookmark(parseInt(id));
      
      setArticles(prev => prev.map(article => {
        if (article.id === id) {
          return { ...article, isBookmarked: result.article.isBookmarked };
        }
        return article;
      }));
    } catch (err) {
      console.error('❌ Erreur lors du bookmark:', err);
    }
  };

  const handleShare = (id: string) => {
    const article = articles.find(a => a.id === id);
    if (!article) return;
    
    const url = `${window.location.origin}/home?article=${id}`;
    
    if (navigator.share) {
      navigator.share({
        title: article.title,
        text: article.description,
        url: url,
      });
    } else {
      navigator.clipboard.writeText(url);
      alert('Lien copié dans le presse-papier !');
    }
  };

  const handleEdit = (id: string) => {
    setEditingArticleId(id);
    setCreateModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet article ?')) return;

    try {
      await articleService.delete(parseInt(id));
      setArticles(prev => prev.filter(article => article.id !== id));
    } catch (err) {
      console.error('❌ Erreur:', err);
      alert(err instanceof Error ? err.message : 'Erreur lors de la suppression');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto" />
          <p className="mt-4 text-gray-600 dark:text-gray-400">Chargement des articles...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 dark:text-red-400 mb-4">⚠️</div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Erreur</h3>
          <p className="text-gray-600 dark:text-gray-400">{error}</p>
          <button
            onClick={fetchArticles}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Articles de la communauté
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Découvrez les derniers articles partagés par nos collaborateurs
          </p>
          {!isAuthenticated() && (
            <p className="mt-2 text-sm text-yellow-600 dark:text-yellow-400">
              ⚠️ Connectez-vous pour liker et sauvegarder des articles
            </p>
          )}
        </div>

        {/* Grid with sticky sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {articles.length === 0 ? (
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-8 text-center">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Aucun article publié
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Soyez le premier à partager votre savoir !
                </p>
                {currentUserId && (
                  <button
                    onClick={() => setCreateModalOpen(true)}
                    className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Créer un article
                  </button>
                )}
              </div>
            ) : (
              <>
                {articles.map((article) => (
                  <div
                    key={article.id}
                    ref={(el) => { articleRefs.current[article.id] = el; }}
                    className="scroll-mt-24 transition-all duration-300"
                  >
                    <ArticleCard
                      article={article}
                      onLike={handleLike}
                      onBookmark={handleBookmark}
                      onShare={handleShare}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      onArticleUpdated={handleArticleSuccess}
                      showActions={isAuthenticated()}
                      currentUserId={currentUserId}
                    />
                  </div>
                ))}
              </>
            )}

            {/* Refresh Button */}
            {articles.length > 0 && (
              <div className="text-center">
                <button 
                  onClick={fetchArticles}
                  className="px-6 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  Actualiser les articles
                </button>
              </div>
            )}
            
            <CreateArticleModal
              isOpen={isCreateModalOpen}
              onClose={handleCloseModal}
              onSuccess={handleArticleSuccess}
              articleId={editingArticleId}
            />
          </div>

          {/* Sticky Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-6">
              <TrendingArticles />
              <TopContributors />
            </div>
          </div>
        </div>
      </div>

      {/* Highlight animation styles */}
      <style jsx global>{`
        @keyframes highlight {
          0% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.5);
            background-color: rgba(59, 130, 246, 0.1);
          }
          50% {
            box-shadow: 0 0 20px 5px rgba(59, 130, 246, 0.3);
            background-color: rgba(59, 130, 246, 0.2);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
            background-color: transparent;
          }
        }
        
        .highlight-article {
          animation: highlight 2s ease-in-out;
        }
      `}</style>
    </div>
  );
}
