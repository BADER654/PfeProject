'use client';

import React, { useEffect, useState } from 'react';
import { TrendingUp, Eye, Heart, AlertCircle } from 'lucide-react';
import ArticleDetailModal from '../modals/ArticleDetailModal';
import { statsService, TrendingArticle } from '../../../services/stats.service';
import { fetchProfileImage } from '../../../services/auth.service';
import { useRouter } from 'next/navigation';

interface TrendingArticlesResponse {
  period: { from: string; to: string };
  articles: TrendingArticle[];
}

function useTrendingArticles(limit = 5) {
  const [data, setData] = useState<TrendingArticlesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const json = await statsService.getTrendingArticles(limit);
        if (!cancelled) setData(json);
      } catch (err: any) {
        if (!cancelled) setError(err.message ?? 'Erreur inconnue');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [limit]);

  return { data, loading, error };
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const getRankColor = (rank: number) => {
  switch (rank) {
    case 1:
      return 'bg-gradient-to-br from-yellow-500 to-orange-500 text-white shadow-lg';
    case 2:
      return 'bg-gradient-to-br from-gray-300 to-gray-400 dark:from-gray-600 dark:to-gray-700 text-white';
    case 3:
      return 'bg-gradient-to-br from-amber-700 to-amber-800 text-white';
    default:
      return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300';
  }
};

const formatNumber = (num: number): string => {
  if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
  return num.toString();
};

// ── Skeleton ───────────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <div className="group p-3 rounded-lg animate-pulse">
      <div className="flex items-start gap-3">
        <div className="h-8 w-8 rounded-lg bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-2.5 w-16 rounded bg-gray-200 dark:bg-gray-700" />
          <div className="h-3 w-full rounded bg-gray-200 dark:bg-gray-700" />
          <div className="h-3 w-3/4 rounded bg-gray-100 dark:bg-gray-800" />
          <div className="flex gap-4">
            <div className="h-2.5 w-14 rounded bg-gray-100 dark:bg-gray-800" />
            <div className="h-2.5 w-14 rounded bg-gray-100 dark:bg-gray-800" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────────────────────────

export default function TrendingArticles({ limit = 5 }: { limit?: number }) {
  const { data, loading, error } = useTrendingArticles(limit);
  const router = useRouter();

  const [selectedArticle, setSelectedArticle] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // États pour suivre les likes/bookmarks dans la liste
  const [articlesState, setArticlesState] = useState<Record<number, {
    isLiked: boolean;
    isBookmarked: boolean;
    likes: number;
    comments: number;
    views: number;
  }>>({});

  // Charger les photos de profil pour chaque article
  const [profileImages, setProfileImages] = useState<Record<number, string>>({});

  useEffect(() => {
    if (data?.articles) {
      // Initialiser les états des articles
      const initialState: Record<number, any> = {};
      data.articles.forEach(article => {
        initialState[article.id] = {
          isLiked: false,
          isBookmarked: false,
          likes: article.stats.likes,
          comments: article.stats.comments,
          views: article.stats.views,
        };
      });
      setArticlesState(initialState);

      // Charger les images de profil
      const loadImages = async () => {
        const images: Record<number, string> = {};
        await Promise.all(
          data.articles.map(async (article) => {
            if (article.author?.id) {
              try {
                const url = await fetchProfileImage(article.author.id);
                if (url) images[article.author.id] = url;
              } catch (error) {
                console.error(`Erreur chargement image pour ${article.author.id}:`, error);
              }
            }
          })
        );
        setProfileImages(images);
      };
      loadImages();
    }
  }, [data]);

  const handleArticleClick = (article: TrendingArticle) => {
    // Récupérer l'état actuel de l'article
    const currentState = articlesState[article.id] || {
      isLiked: false,
      isBookmarked: false,
      likes: article.stats.likes,
      comments: article.stats.comments,
      views: article.stats.views,
    };

    // Créer l'article au format attendu par le modal
    const modalArticle = {
      id: String(article.id),
      title: article.title,
      content: article.content,
      description: article.description,
      author: {
        id: article.author.id,
        name: article.author.name,
        initials: article.author.initials,
        department: article.author.department || '',
        avatar: profileImages[article.author.id],
      },
      category: {
        name: article.category.name,
        slug: article.category.slug,
      },
      tags: article.tags,
      publishedAt: article.publishedAt,
      status: 'published' as const,
      stats: {
        likes: currentState.likes,
        comments: currentState.comments,
        views: currentState.views,
      },
      isLiked: currentState.isLiked,
      isBookmarked: currentState.isBookmarked,
    };
    
    setSelectedArticle(modalArticle);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedArticle(null);
  };

  // Callbacks pour les mises à jour depuis le modal
  const handleModalLikeUpdate = (isLiked: boolean, likesCount: number) => {
    if (selectedArticle) {
      setArticlesState(prev => ({
        ...prev,
        [parseInt(selectedArticle.id)]: {
          ...prev[parseInt(selectedArticle.id)],
          isLiked,
          likes: likesCount,
        },
      }));
    }
  };

  const handleModalBookmarkUpdate = (isBookmarked: boolean) => {
    if (selectedArticle) {
      setArticlesState(prev => ({
        ...prev,
        [parseInt(selectedArticle.id)]: {
          ...prev[parseInt(selectedArticle.id)],
          isBookmarked,
        },
      }));
    }
  };

  const handleModalCommentAdded = (commentsCount: number) => {
    if (selectedArticle) {
      setArticlesState(prev => ({
        ...prev,
        [parseInt(selectedArticle.id)]: {
          ...prev[parseInt(selectedArticle.id)],
          comments: commentsCount,
        },
      }));
    }
  };

  const handleModalViewIncremented = (viewsCount: number) => {
    if (selectedArticle) {
      setArticlesState(prev => ({
        ...prev,
        [parseInt(selectedArticle.id)]: {
          ...prev[parseInt(selectedArticle.id)],
          views: viewsCount,
        },
      }));
    }
  };

  // Fonctions vides pour les callbacks requis par le modal
  const handleLike = () => {};
  const handleBookmark = () => {};
  const handleShare = () => {};

  return (
    <>
      <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm hover:shadow-md transition-shadow duration-300">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-red-100 to-pink-100 dark:from-red-900/30 dark:to-pink-900/30">
              <TrendingUp className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Articles tendances
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Les plus populaires cette semaine
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-full">
            🔥 Tendance
          </span>
        </div>

        {/* Articles List */}
        <div className="space-y-4">

          {/* Loading */}
          {loading && Array.from({ length: limit }).map((_, i) => (
            <SkeletonRow key={i} />
          ))}

          {/* Error */}
          {!loading && error && (
            <div className="flex items-center gap-2 py-6 justify-center text-sm text-red-500 dark:text-red-400">
              <AlertCircle className="h-4 w-4" />
              <span>Impossible de charger les articles</span>
            </div>
          )}

          {/* Empty */}
          {!loading && !error && data?.articles.length === 0 && (
            <p className="py-6 text-center text-sm text-gray-400 dark:text-gray-500">
              Aucun article publié cette semaine.
            </p>
          )}

          {/* Data */}
          {!loading && !error && data?.articles.map((article) => {
            const articleState = articlesState[article.id] || {
              isLiked: false,
              isBookmarked: false,
              likes: article.stats.likes,
              comments: article.stats.comments,
              views: article.stats.views,
            };

            return (
              <div
                key={article.id}
                onClick={() => handleArticleClick(article)}
                className="group p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors duration-200 cursor-pointer active:scale-[0.98] select-none"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleArticleClick(article);
                  }
                }}
              >
                <div className="flex items-start gap-3">

                  {/* Rank Badge */}
                  <div className="flex-shrink-0">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${getRankColor(article.rank)} font-bold text-sm transition-transform group-hover:scale-110`}>
                      {article.rank}
                    </div>
                  </div>

                  {/* Article Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full">
                        {article.category.name}
                      </span>
                    </div>

                    <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2 leading-relaxed">
                      {article.title}
                    </h4>

                    {/* Stats avec les états mis à jour */}
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                        <Eye className="h-3.5 w-3.5" />
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          {formatNumber(articleState.views)}
                        </span>
                        <span>vues</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                        <Heart 
                          className={`h-3.5 w-3.5 ${
                            articleState.isLiked 
                              ? 'fill-red-500 text-red-500' 
                              : 'text-red-500 dark:text-red-400'
                          }`} 
                        />
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          {formatNumber(articleState.likes)}
                        </span>
                        <span>j'aime</span>
                      </div>
                    </div>
                  </div>

                  {/* Trending Arrow */}
                  <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <svg className="h-5 w-5 text-gray-400 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Article Detail Modal */}
      {selectedArticle && (
        <ArticleDetailModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          article={selectedArticle}
          onLike={handleLike}
          onBookmark={handleBookmark}
          onShare={handleShare}
          onModalLikeUpdate={handleModalLikeUpdate}
          onModalBookmarkUpdate={handleModalBookmarkUpdate}
          onModalCommentAdded={handleModalCommentAdded}
          onModalViewIncremented={handleModalViewIncremented}
        />
      )}
    </>
  );
}