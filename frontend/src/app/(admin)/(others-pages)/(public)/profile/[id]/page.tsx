'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ArticleCard from '@/components/article/ArticleCard';
import { FileText, ChevronLeft, Heart, Eye } from 'lucide-react';
import UserAboutCard from '@/components/public-profile/UserAboutCard';
import UserStatsCard from '@/components/public-profile/UserStatsCard';
import UserProfileHeader from '@/components/public-profile/UserProfileHeader';
import FollowTabs from '@/components/follow/FollowTabs';
import { getCurrentUserId, isAuthenticated } from '../../../../../../../services/auth.service';
import { articleService } from '../../../../../../../services/article.service';
import { userService, User as UserType } from '../../../../../../../services/user.service';
import { followService } from '../../../../../../../services/follow.service';

interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  bio: string | null;
  department: string | null;
  country: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  facebook: string | null;
  twitter: string | null;
  linkedin: string | null;
  instagram: string | null;
  profileImage: string | null;
  avatar?: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UserArticle {
  id: string;
  title: string;
  description: string;
  content: string;
  author: {
    id?: number;
    name: string;
    initials: string;
    department: string;
    avatar?: string;
  };
  category: {
    name: string;
    slug: string;
  };
  tags: string[];
  publishedAt: string;
  status: 'draft' | 'published' | 'pending' | 'rejected';
  stats: {
    likes: number;
    comments: number;
    views: number;
  };
  isLiked: boolean;
  isBookmarked: boolean;
  isFeatured?: boolean;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export default function PublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.id as string;
  
  const [activeTab, setActiveTab] = useState<'articles' | 'about'>('articles');
  const [user, setUser] = useState<User | null>(null);
  const [userArticles, setUserArticles] = useState<UserArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  
  // Follow stats
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [friendsCount, setFriendsCount] = useState(0);
  const [showFollowSection, setShowFollowSection] = useState(false);
  const [followSectionTab, setFollowSectionTab] = useState<'followers' | 'following' | 'friends'>('followers');

  useEffect(() => {
    const userIdFromToken = getCurrentUserId();
    const isAuth = isAuthenticated();
    
    setAuthenticated(isAuth);
    setCurrentUserId(userIdFromToken);
  }, []);

  useEffect(() => {
    const fetchUserData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Fetch user data using service
        const userData = await userService.findOne(Number(userId));
        
        const normalizedUser = {
          ...userData,
          avatar: userData.avatar || userData.profileImage
        };
        
        setUser(normalizedUser);
        
        // Fetch follow stats
        try {
          const followStats = await followService.getUserFollowStats(Number(userId));
          setFollowersCount(followStats.followersCount);
          setFollowingCount(followStats.followingCount);
          setFriendsCount(followStats.friendsCount);
        } catch (err) {
          console.error('Error loading follow stats:', err);
        }
        
        // Fetch user articles using service
        const articles = await articleService.getArticlesByUserId(Number(userId));
        
        // Transform articles
        const formattedArticles: UserArticle[] = articles.map((article: any) => {
          const authorName = article.author 
            ? `${article.author.firstName || ''} ${article.author.lastName || ''}`.trim() 
            : 'Utilisateur';
          
          const initials = authorName
            .split(' ')
            .map((n: string) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2) || 'U';

          let tags: string[] = [];
          if (Array.isArray(article.tags)) {
            tags = article.tags.map((tag: any) => {
              if (typeof tag === 'string') return tag;
              if (tag && typeof tag === 'object' && tag.name) return tag.name;
              return String(tag);
            });
          }
          
          // Check if current user liked this article
          let isLiked = false;
          if (currentUserId && article.likes && Array.isArray(article.likes)) {
            isLiked = article.likes.some((like: any) => 
              like.id === currentUserId || 
              like.userId === currentUserId || 
              like.user?.id === currentUserId
            );
          }
          
          // Check if current user bookmarked this article
          let isBookmarked = false;
          if (currentUserId && article.bookmarks && Array.isArray(article.bookmarks)) {
            isBookmarked = article.bookmarks.some((bookmark: any) => 
              bookmark.id === currentUserId || 
              bookmark.userId === currentUserId || 
              bookmark.user?.id === currentUserId
            );
          }

          return {
            id: String(article.id),
            title: article.title,
            description: article.description || article.content?.substring(0, 180) + '...' || '',
            content: article.content || '',
            author: {
              id: article.author?.id,
              name: authorName,
              initials: initials,
              department: article.author?.role || 'Membre',
              avatar: article.author?.profileImage || undefined
            },
            category: {
              name: article.category?.name || 'Non classé',
              slug: article.category?.name?.toLowerCase().replace(/\s+/g, '-') || 'non-classe'
            },
            tags: tags,
            publishedAt: article.publishedAt || article.createdAt,
            status: article.status || 'published',
            stats: {
              likes: article.likes?.length || article.stats?.likes || 0,
              comments: article.comments?.length || article.stats?.comments || 0,
              views: article.viewsCount || article.stats?.views || 0,
            },
            isLiked: isLiked,
            isBookmarked: isBookmarked,
            isFeatured: false,
          };
        });
        
        setUserArticles(formattedArticles);
        
      } catch (err: any) {
        console.error('Erreur:', err);
        if (err.message?.includes('404') || err.message?.includes('non trouvé')) {
          setError('Utilisateur non trouvé');
        } else {
          setError('Impossible de charger les données du profil');
        }
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      fetchUserData();
    }
  }, [userId, authenticated, currentUserId]);

  const handleLike = async (id: string) => {
    if (!isAuthenticated()) {
      alert('Veuillez vous connecter pour liker un article');
      return;
    }
    
    try {
      const article = userArticles.find(a => a.id === id);
      if (!article) return;

      // Optimistic update
      setUserArticles(prev => prev.map(article => {
        if (article.id === id) {
          const newIsLiked = !article.isLiked;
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

      const result = await articleService.toggleLike(parseInt(id));
      
      // Update with actual data from server
      setUserArticles(prev => prev.map(article => {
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
      console.error('Erreur like:', err);
      alert('Erreur lors du like');
    }
  };

  const handleBookmark = async (id: string) => {
    if (!isAuthenticated()) {
      alert('Veuillez vous connecter pour sauvegarder un article');
      return;
    }
    
    try {
      const article = userArticles.find(a => a.id === id);
      if (!article) return;

      // Optimistic update
      setUserArticles(prev => prev.map(article => {
        if (article.id === id) {
          return {
            ...article,
            isBookmarked: !article.isBookmarked
          };
        }
        return article;
      }));

      const result = await articleService.toggleBookmark(parseInt(id));
      
      // Update with actual data from server
      setUserArticles(prev => prev.map(article => {
        if (article.id === id) {
          return { ...article, isBookmarked: result.article.isBookmarked };
        }
        return article;
      }));
      
    } catch (err) {
      console.error('Erreur bookmark:', err);
      alert('Erreur lors du bookmark');
    }
  };

  const handleShare = (id: string) => {
    const url = `${window.location.origin}/articles/${id}`;
    navigator.clipboard.writeText(url);
    alert('Lien copié !');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatUserForHeader = (user: User) => {
    return {
      id: user.id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      profileImage: user.profileImage || user.avatar ? `/api/users/profile-image/${user.id}` : "/images/user/owner.jpg",
      role: user.role,
      department: user.role,
      email: user.email,
      isOnline: user.isOnline || false,
      lastSeenAt: user.lastSeenAt || null,
    };
  };

  const formatUserForAbout = (user: User) => {
    const location = [user.city, user.state, user.country]
      .filter(Boolean)
      .join(', ') || 'Localisation non spécifiée';

    const extractUsername = (url: string | null) => {
      if (!url) return null;
      if (url.startsWith('http')) return url;
      return url;
    };

    return {
      id: user.id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      bio: user.bio || '',
      role: user.role,
      department: user.role,
      profileImage: user.profileImage || user.avatar ? `/api/users/profile-image/${user.id}` : "/images/user/owner.jpg",
      location,
      website: undefined,
      joinDate: user.createdAt,
      badges: [],
      expertise: [],
      socialLinks: {
        facebook: extractUsername(user.facebook),
        twitter: extractUsername(user.twitter),
        linkedin: extractUsername(user.linkedin),
        instagram: extractUsername(user.instagram)
      }
    };
  };

  // Calculate statistics
  const userStats = {
    totalArticles: userArticles.length,
    totalLikes: userArticles.reduce((sum, article) => sum + (article.stats?.likes || 0), 0),
    totalComments: userArticles.reduce((sum, article) => sum + (article.stats?.comments || 0), 0),
    totalViews: userArticles.reduce((sum, article) => sum + (article.stats?.views || 0), 0),
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="mx-auto max-w-7xl px-4 py-8">
          <button
            onClick={() => router.back()}
            className="mb-6 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300 transition-colors"
          >
            <ChevronLeft size={20} />
            Retour
          </button>
          
          {/* Skeleton loader */}
          <div className="mb-8 animate-pulse">
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="w-32 h-32 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
              <div className="flex-1 space-y-4">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-64"></div>
                <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-48"></div>
                <div className="flex gap-4">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="mx-auto max-w-7xl px-4 py-8">
          <button
            onClick={() => router.back()}
            className="mb-6 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300 transition-colors"
          >
            <ChevronLeft size={20} />
            Retour
          </button>
          
          <div className="text-center max-w-md mx-auto">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm">
              <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">😕</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Profil non trouvé
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {error || "L'utilisateur que vous recherchez n'existe pas ou a été supprimé."}
              </p>
              <button
                onClick={() => router.push('/')}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Retour à l'accueil
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Back button */}
        <button
          onClick={() => router.back()}
          className="mb-6 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300 transition-colors"
        >
          <ChevronLeft size={20} />
          Retour
        </button>

        {/* Public profile header */}
        <UserProfileHeader 
          user={formatUserForHeader(user)} 
          stats={userStats}
          currentUserId={currentUserId}
          followersCount={followersCount}
          followingCount={followingCount}
          friendsCount={friendsCount}
          onFollowersClick={() => {
            setFollowSectionTab('followers');
            setShowFollowSection(true);
          }}
          onFollowingClick={() => {
            setFollowSectionTab('following');
            setShowFollowSection(true);
          }}
          onFriendsClick={() => {
            setFollowSectionTab('friends');
            setShowFollowSection(true);
          }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left column: Profile info */}
          <div className="space-y-6">
            <UserAboutCard user={formatUserForAbout(user)} />
            <UserStatsCard stats={userStats} />
          </div>

          {/* Right column: Main content */}
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
              
              {/* Follow Section View */}
              {showFollowSection ? (
                <>
                  {/* Header with back button */}
                  <div className="flex items-center justify-between mb-4">
                    <button
                      onClick={() => setShowFollowSection(false)}
                      className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 12H5M12 19l-7-7 7-7"/>
                      </svg>
                      <span>Retour au profil</span>
                    </button>
                  </div>

                  <FollowTabs 
                    userId={Number(userId)}
                    isCurrentUser={currentUserId === Number(userId)}
                    onClose={() => setShowFollowSection(false)}
                    initialTab={followSectionTab}
                  />
                </>
              ) : (
                <>
                  {/* Tabs */}
                  <div className="flex border-b border-gray-200 dark:border-gray-800 mb-6">
                    <button
                      onClick={() => setActiveTab('articles')}
                      className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                        activeTab === 'articles'
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                          : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300'
                      }`}
                    >
                      Articles ({userArticles.length})
                    </button>
                    <button
                      onClick={() => setActiveTab('about')}
                      className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                        activeTab === 'about'
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                          : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300'
                      }`}
                    >
                      À propos
                    </button>
                  </div>

                  {/* Articles list OR About section */}
              <div className="space-y-6">
                {activeTab === 'articles' ? (
                  userArticles.length > 0 ? (
                    <>
                      {userArticles.map((article) => (
                        <ArticleCard
                          key={article.id}
                          article={article}
                          onLike={handleLike}
                          onBookmark={handleBookmark}
                          onShare={handleShare}
                          showActions={authenticated}
                        />
                      ))}
                      
                      {/* Performance summary */}
                      <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-800">
                        <h4 className="font-semibold text-gray-800 dark:text-white/90 mb-4">
                          Résumé des performances
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            <div className="text-sm text-blue-600 dark:text-blue-400">Engagement moyen</div>
                            <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
                              {userStats.totalArticles > 0 
                                ? Math.round((userStats.totalLikes + userStats.totalComments) / userStats.totalArticles)
                                : 0}
                            </div>
                          </div>
                          <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                            <div className="text-sm text-green-600 dark:text-green-400">Vues/article</div>
                            <div className="text-lg font-bold text-green-700 dark:text-green-300">
                              {userStats.totalArticles > 0 
                                ? Math.round(userStats.totalViews / userStats.totalArticles)
                                : 0}
                            </div>
                          </div>
                          <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                            <div className="text-sm text-purple-600 dark:text-purple-400">Taux de likes</div>
                            <div className="text-lg font-bold text-purple-700 dark:text-purple-300">
                              {userStats.totalViews > 0 
                                ? Math.round((userStats.totalLikes / userStats.totalViews) * 100)
                                : 0}%
                            </div>
                          </div>
                          <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                            <div className="text-sm text-orange-600 dark:text-orange-400">Taux de commentaires</div>
                            <div className="text-lg font-bold text-orange-700 dark:text-orange-300">
                              {userStats.totalViews > 0 
                                ? Math.round((userStats.totalComments / userStats.totalViews) * 100)
                                : 0}%
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="py-12 text-center">
                      <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FileText className="text-gray-400 dark:text-gray-500" size={24} />
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                        Aucun article publié
                      </h3>
                      <p className="text-gray-500 dark:text-gray-400">
                        {user.firstName} n'a pas encore publié d'articles.
                      </p>
                    </div>
                  )
                ) : (
                  // About section
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">
                        Bio
                      </h3>
                      <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                        {user.bio || "Aucune biographie n'a été renseignée."}
                      </p>
                    </div>

                    {/* Latest articles */}
                    {userArticles.length > 0 && (
                      <div className="pt-6 border-t border-gray-200 dark:border-gray-800">
                        <h4 className="font-semibold text-gray-800 dark:text-white/90 mb-4">
                          Dernières publications
                        </h4>
                        <div className="space-y-3">
                          {userArticles.slice(0, 3).map((article) => (
                            <div
                              key={article.id}
                              className="p-4 border border-gray-200 dark:border-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors cursor-pointer"
                              onClick={() => router.push(`/articles/${article.id}`)}
                            >
                              <h5 className="font-medium text-gray-800 dark:text-white mb-2 line-clamp-1">
                                {article.title}
                              </h5>
                              <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                                <span>{formatDate(article.publishedAt)}</span>
                                <span className="flex items-center gap-2">
                                  <Heart size={12} className={article.isLiked ? 'text-red-500 fill-red-500' : ''} />
                                  <span>{article.stats?.likes || 0}</span>
                                  <Eye size={12} className="ml-2" />
                                  <span>{article.stats?.views || 0}</span>
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
