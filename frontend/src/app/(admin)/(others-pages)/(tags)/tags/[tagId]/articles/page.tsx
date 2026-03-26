// app/(admin)/(others-pages)/(tags)/tag/[tagId]/articles/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, FileText, TrendingUp, Clock, Eye, Tag } from 'lucide-react';
import ArticleCard from '@/components/article/ArticleCard';

interface TagData {
  id: number;
  name: string;
  articleCount?: number;
}

export default function TagArticlesPage() {
  const params = useParams();
  const router = useRouter();
  const tagId = params.tagId as string;
  
  const [tag, setTag] = useState<TagData | null>(null);
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'views'>('recent');
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  // Récupérer l'ID utilisateur depuis le token
  const getUserIdFromToken = () => {
    const token = localStorage.getItem('auth_token');
    if (!token) return null;
    
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      
      const decoded = JSON.parse(jsonPayload);
      return decoded.sub || decoded.id || decoded.userId || null;
    } catch {
      const userIdFromStorage = localStorage.getItem('userId');
      return userIdFromStorage ? parseInt(userIdFromStorage) : null;
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const userIdFromToken = getUserIdFromToken();
    
    if (token && userIdFromToken) {
      setIsAuthenticated(true);
      setCurrentUserId(userIdFromToken);
    } else {
      const userIdFromStorage = localStorage.getItem('userId');
      if (userIdFromStorage) {
        setIsAuthenticated(true);
        setCurrentUserId(parseInt(userIdFromStorage));
      } else {
        setIsAuthenticated(false);
        setCurrentUserId(null);
      }
    }
  }, []);

  useEffect(() => {
    loadTagAndArticles();
  }, [tagId, sortBy]);

  const loadTagAndArticles = async () => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('auth_token');
      const headers: HeadersInit = token ? { 'Authorization': `Bearer ${token}` } : {};

      // Charger les infos du tag
      const tagResponse = await fetch(`${API_URL}/api/tags/${tagId}`, {
        headers,
      });

      if (!tagResponse.ok) {
        throw new Error('Tag introuvable');
      }

      const tagData = await tagResponse.json();
      setTag({
        id: tagData.id,
        name: tagData.name,
        articleCount: tagData.articles?.length || 0,
      });

      // Charger tous les articles
      const articlesResponse = await fetch(`${API_URL}/api/articles`, {
        headers,
      });

      if (!articlesResponse.ok) {
        throw new Error('Erreur lors du chargement des articles');
      }

      const allArticles = await articlesResponse.json();

      // Filtrer les articles qui ont ce tag et sont publiés
      let filteredArticles = allArticles.filter((article: any) => {
        // Vérifier si l'article a le tag recherché
        const hasTag = article.tags?.some((t: any) => {
          if (typeof t === 'object' && t !== null) {
            return t.id === parseInt(tagId) || t.name === tagData.name;
          }
          return t === tagData.name || t === parseInt(tagId);
        });
        
        return hasTag && article.status === 'published';
      });

      // Transformer les articles pour ArticleCard
      const formatted = filteredArticles.map((article: any) => {
        // Extraire les informations de l'auteur
        const authorName = article.author 
          ? `${article.author.firstName || ''} ${article.author.lastName || ''}`.trim()
          : 'Utilisateur';
        
        const authorInitials = authorName
          .split(' ')
          .map((n: string) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2) || 'U';

        return {
          id: String(article.id),
          title: article.title,
          description: article.description || article.content?.substring(0, 150) + '...' || '',
          content: article.content || '',
          author: {
            id: article.author?.id,
            name: authorName,
            initials: authorInitials,
            department: article.author?.role || article.author?.department || 'Membre',
            avatar: article.author?.profileImage || null,
          },
          category: article.category ? {
            id: article.category.id,
            name: article.category.name,
            slug: article.category.name?.toLowerCase().replace(/\s+/g, '-') || 'non-classe'
          } : { 
            name: 'Non classé', 
            slug: 'non-classe' 
          },
          tags: article.tags?.map((t: any) => typeof t === 'object' ? t.name : t) || [],
          publishedAt: article.publishedAt || article.createdAt,
          status: article.status || 'published',
          stats: {
            likes: article.likes?.length || article.stats?.likes || 0,
            comments: article.comments?.length || article.stats?.comments || 0,
            views: article.viewsCount || article.stats?.views || 0,
          },
          isLiked: article.isLiked || false,
          isBookmarked: article.isBookmarked || false,
          isFeatured: false,
        };
      });

      // Trier selon le critère sélectionné
      switch (sortBy) {
        case 'popular':
          formatted.sort((a: any, b: any) => b.stats.likes - a.stats.likes);
          break;
        case 'views':
          formatted.sort((a: any, b: any) => b.stats.views - a.stats.views);
          break;
        case 'recent':
        default:
          formatted.sort((a: any, b: any) => 
            new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
          );
      }

      setArticles(formatted);
    } catch (err: any) {
      console.error('Error loading tag articles:', err);
      setError(err.message || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (id: string) => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      alert('Veuillez vous connecter pour liker un article');
      return;
    }
    
    try {
      const article = articles.find(a => a.id === id);
      if (!article) return;

      const newIsLiked = !article.isLiked;
      
      // Optimistic update
      setArticles(prev => prev.map(article => {
        if (article.id === id) {
          return {
            ...article,
            isLiked: newIsLiked,
            stats: {
              ...article.stats,
              likes: article.stats.likes + (newIsLiked ? 1 : -1)
            }
          };
        }
        return article;
      }));

      const response = await fetch(`${API_URL}/api/articles/${id}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Erreur lors du like');
      }
      
    } catch (err) {
      console.error('Erreur like:', err);
      alert('Erreur lors du like');
      await loadTagAndArticles();
    }
  };

  const handleBookmark = async (id: string) => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      alert('Veuillez vous connecter pour sauvegarder un article');
      return;
    }
    
    try {
      const article = articles.find(a => a.id === id);
      if (!article) return;

      const newIsBookmarked = !article.isBookmarked;
      
      setArticles(prev => prev.map(article => {
        if (article.id === id) {
          return {
            ...article,
            isBookmarked: newIsBookmarked
          };
        }
        return article;
      }));

      const response = await fetch(`${API_URL}/api/articles/${id}/bookmark`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Erreur lors du bookmark');
      }
      
    } catch (err) {
      console.error('Erreur bookmark:', err);
      alert('Erreur lors du bookmark');
      await loadTagAndArticles();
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
      }).catch(() => {
        navigator.clipboard.writeText(url);
        alert('Lien copié !');
      });
    } else {
      navigator.clipboard.writeText(url);
      alert('Lien copié !');
    }
  };

  const getSortIcon = (type: typeof sortBy) => {
    if (sortBy !== type) return null;
    switch (type) {
      case 'recent': return <Clock className="w-4 h-4" />;
      case 'popular': return <TrendingUp className="w-4 h-4" />;
      case 'views': return <Eye className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Chargement des articles...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="h-8 w-8 text-red-600 dark:text-red-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Erreur</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">{error}</p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => router.back()}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              Retour
            </button>
            <button
              onClick={loadTagAndArticles}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="mx-auto max-w-7xl px-4 py-8">
        
        {/* Header avec retour */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Retour</span>
          </button>

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Tag className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  {tag?.name}
                </h1>
              </div>
              <div className="flex items-center gap-4 mt-3">
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {articles.length} article{articles.length > 1 ? 's' : ''}
                </span>
                {tag?.articleCount && tag.articleCount > articles.length && (
                  <span className="text-xs text-yellow-600 dark:text-yellow-400">
                    {tag.articleCount - articles.length} article{tag.articleCount - articles.length > 1 ? 's' : ''} non publié{tag.articleCount - articles.length > 1 ? 's' : ''}
                  </span>
                )}
                {!isAuthenticated && (
                  <span className="text-xs text-yellow-600 dark:text-yellow-400">
                    Connectez-vous pour interagir
                  </span>
                )}
              </div>
            </div>

            {/* Filtres de tri */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500 dark:text-gray-400 hidden sm:inline">
                Trier par:
              </span>
              <div className="flex items-center gap-2 bg-white dark:bg-gray-900 rounded-lg p-1 border border-gray-200 dark:border-gray-800">
                <button
                  onClick={() => setSortBy('recent')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    sortBy === 'recent'
                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span className="hidden sm:inline">Récents</span>
                </button>
                <button
                  onClick={() => setSortBy('popular')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    sortBy === 'popular'
                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span className="hidden sm:inline">Populaires</span>
                </button>
                <button
                  onClick={() => setSortBy('views')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    sortBy === 'views'
                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  <span className="hidden sm:inline">Vues</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Liste des articles */}
        {articles.length > 0 ? (
          <div className="space-y-6">
            {articles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                onLike={handleLike}
                onBookmark={handleBookmark}
                onShare={handleShare}
                showActions={isAuthenticated}
                currentUserId={currentUserId}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <Tag className="h-8 w-8 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Aucun article avec ce tag
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Ce tag n'est associé à aucun article publié pour le moment.
            </p>
            <button
              onClick={() => router.back()}
              className="px-6 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              Retour
            </button>
          </div>
        )}
      </div>
    </div>
  );
}