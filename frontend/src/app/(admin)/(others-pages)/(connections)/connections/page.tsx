// app/(admin)/(others-pages)/connections/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Users, UserCheck, UserPlus, Search, Filter, X, 
  Loader2, Mail, ChevronLeft, UserMinus, Heart, 
  MessageCircle, Eye, TrendingUp
} from 'lucide-react';
import Avatar from '@/components/ui/avatar/Avatar';
import { followService ,FollowRelationshipDto, FollowStatsDto } from '../../../../../../services/follow.service';

type TabType = 'followers' | 'following' | 'friends' | 'suggestions';

export default function ConnectionsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('followers');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'activity'>('date');
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  
  // Data
  const [followers, setFollowers] = useState<FollowRelationshipDto[]>([]);
  const [following, setFollowing] = useState<FollowRelationshipDto[]>([]);
  const [friends, setFriends] = useState<FollowRelationshipDto[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [stats, setStats] = useState<FollowStatsDto | null>(null);
  
  // Actions state
  const [processingIds, setProcessingIds] = useState<Set<number>>(new Set());
  const [followStates, setFollowStates] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setCurrentUserId(payload.sub);
      loadAllData();
    } catch (err) {
      console.error('Erreur token:', err);
      router.push('/login');
    }
  }, [router]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [followersData, followingData, friendsData, statsData, suggestionsData] = await Promise.all([
        followService.getFollowers(),
        followService.getFollowing(),
        followService.getFriends(),
        followService.getFollowStats(),
        followService.getFriendSuggestions(20),
      ]);

      setFollowers(followersData);
      setFollowing(followingData);
      setFriends(friendsData);
      setStats(statsData);
      setSuggestions(suggestionsData);

      // Charger l'état de follow pour les suggestions
      const states: Record<number, boolean> = {};
      for (const suggestion of suggestionsData) {
        try {
          const status = await followService.isFollowing(suggestion.id);
          states[suggestion.id] = status.isFollowing;
        } catch {
          states[suggestion.id] = false;
        }
      }
      setFollowStates(states);
    } catch (err) {
      console.error('Erreur chargement données:', err);
      showToast('Erreur de chargement', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async (userId: number) => {
    setProcessingIds(prev => new Set(prev).add(userId));
    try {
      await followService.sendFollowRequest(userId);
      setFollowStates(prev => ({ ...prev, [userId]: true }));
      showToast('Demande envoyée', 'success');
    } catch (err: any) {
      showToast(err.message || 'Erreur', 'error');
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  const handleUnfollow = async (userId: number, userName: string) => {
    if (!confirm(`Voulez-vous ne plus suivre ${userName} ?`)) return;

    setProcessingIds(prev => new Set(prev).add(userId));
    try {
      await followService.unfollow(userId);
      setFollowing(prev => prev.filter(u => u.id !== userId));
      setFriends(prev => prev.filter(u => u.id !== userId));
      showToast('Vous ne suivez plus cet utilisateur', 'success');
      await loadAllData(); // Refresh stats
    } catch (err: any) {
      showToast(err.message || 'Erreur', 'error');
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  const handleRemoveFollower = async (userId: number, userName: string) => {
    if (!confirm(`Retirer ${userName} de vos abonnés ?`)) return;

    setProcessingIds(prev => new Set(prev).add(userId));
    try {
      await followService.removeFollower(userId);
      setFollowers(prev => prev.filter(u => u.id !== userId));
      setFriends(prev => prev.filter(u => u.id !== userId));
      showToast('Abonné retiré', 'success');
      await loadAllData(); // Refresh stats
    } catch (err: any) {
      showToast(err.message || 'Erreur', 'error');
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    const toast = document.createElement('div');
    toast.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-xl text-white transition-all ${
      type === 'success' ? 'bg-green-600' : 'bg-red-600'
    }`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  };

  const getCurrentData = () => {
    switch (activeTab) {
      case 'followers': return followers;
      case 'following': return following;
      case 'friends': return friends;
      case 'suggestions': return suggestions;
      default: return [];
    }
  };

  const filteredAndSortedData = useMemo(() => {
    let data = getCurrentData();

    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      data = data.filter(user => 
        `${user.firstName} ${user.lastName}`.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query)
      );
    }

    // Sort
    const sorted = [...data].sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
        case 'date':
          if (a.followedAt && b.followedAt) {
            return new Date(b.followedAt).getTime() - new Date(a.followedAt).getTime();
          }
          return 0;
        case 'activity':
          // Tri par activité - à implémenter selon vos données
          return 0;
        default:
          return 0;
      }
    });

    return sorted;
  }, [activeTab, followers, following, friends, suggestions, searchQuery, sortBy]);

  const tabs = [
    { 
      id: 'followers' as TabType, 
      label: 'Abonnés', 
      icon: Users, 
      count: stats?.followersCount || 0,
      color: 'text-blue-600 dark:text-blue-400'
    },
    { 
      id: 'following' as TabType, 
      label: 'Abonnements', 
      icon: UserCheck, 
      count: stats?.followingCount || 0,
      color: 'text-purple-600 dark:text-purple-400'
    },
    { 
      id: 'friends' as TabType, 
      label: 'Amis', 
      icon: Heart, 
      count: stats?.friendsCount || 0,
      color: 'text-pink-600 dark:text-pink-400'
    },
    { 
      id: 'suggestions' as TabType, 
      label: 'Suggestions', 
      icon: TrendingUp, 
      count: suggestions.length,
      color: 'text-green-600 dark:text-green-400'
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-16 w-16 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Chargement de vos connexions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="mx-auto max-w-7xl px-4 py-8">
        
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="mb-4 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300 transition-colors"
          >
            <ChevronLeft size={20} />
            Retour
          </button>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Mes Connexions
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Gérez vos abonnés, abonnements et découvrez de nouvelles personnes
              </p>
            </div>

            {/* Stats rapides */}
            <div className="flex gap-3">
              <div className="px-4 py-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <p className="text-sm text-blue-600 dark:text-blue-400">Abonnés</p>
                <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                  {stats?.followersCount || 0}
                </p>
              </div>
              <div className="px-4 py-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <p className="text-sm text-purple-600 dark:text-purple-400">Abonnements</p>
                <p className="text-2xl font-bold text-purple-700 dark:text-purple-300">
                  {stats?.followingCount || 0}
                </p>
              </div>
              <div className="px-4 py-2 bg-pink-100 dark:bg-pink-900/30 rounded-lg">
                <p className="text-sm text-pink-600 dark:text-pink-400">Amis</p>
                <p className="text-2xl font-bold text-pink-700 dark:text-pink-300">
                  {stats?.friendsCount || 0}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-1 mb-6">
          <div className="grid grid-cols-4 gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
                    activeTab === tab.id
                      ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800/50'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${activeTab === tab.id ? tab.color : ''}`} />
                  <div className="text-center sm:text-left">
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden text-xs">{tab.label.split(' ')[0]}</span>
                    <span className={`ml-1.5 px-2 py-0.5 rounded-full text-xs font-bold ${
                      activeTab === tab.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                    }`}>
                      {tab.count}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher par nom ou email..."
                className="pl-10 pr-10 py-2.5 w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-gray-900 dark:text-white placeholder:text-gray-400"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
                >
                  <X className="h-4 w-4 text-gray-400" />
                </button>
              )}
            </div>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            >
              <option value="date">Plus récents</option>
              <option value="name">Nom (A-Z)</option>
              <option value="activity">Plus actifs</option>
            </select>
          </div>
        </div>

        {/* List */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
          {filteredAndSortedData.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="text-gray-400" size={32} />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                {searchQuery ? 'Aucun résultat' : 'Aucune connexion'}
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                {searchQuery 
                  ? 'Essayez avec un autre terme de recherche' 
                  : activeTab === 'suggestions'
                    ? 'Aucune suggestion pour le moment'
                    : 'Commencez à suivre des personnes'}
              </p>
              {activeTab === 'suggestions' && !searchQuery && (
                <button
                  onClick={loadAllData}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Rafraîchir les suggestions
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredAndSortedData.map((user) => {
                const isProcessing = processingIds.has(user.id);
                const isFollowing = followStates[user.id];
                const isFriend = friends.some(f => f.id === user.id);
                
                return (
                  <div key={user.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      <button 
                        onClick={() => router.push(`/profile/${user.id}`)}
                        className="flex-shrink-0"
                      >
                        <Avatar
                          src={user.profileImage || ''}
                          alt={`${user.firstName} ${user.lastName}`}
                          size="large"
                        />
                      </button>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <button
                          onClick={() => router.push(`/profile/${user.id}`)}
                          className="text-left w-full"
                        >
                          <p className="font-semibold text-gray-900 dark:text-white truncate hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                            {user.firstName} {user.lastName}
                            {isFriend && (
                              <span className="ml-2 px-2 py-0.5 bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-400 text-xs font-medium rounded-full">
                                Ami
                              </span>
                            )}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                            {user.email}
                          </p>
                          
                          {/* Info supplémentaire selon l'onglet */}
                          {activeTab === 'suggestions' && (user as any).mutualFriendsCount > 0 && (
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                              {(user as any).mutualFriendsCount} ami{(user as any).mutualFriendsCount > 1 ? 's' : ''} en commun
                            </p>
                          )}
                          {activeTab === 'suggestions' && (user as any).reason && (
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                              {(user as any).reason}
                            </p>
                          )}
                          {user.followedAt && activeTab !== 'suggestions' && (
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                              Depuis {new Date(user.followedAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                            </p>
                          )}
                        </button>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 flex-shrink-0">
                        <a
                          href={`mailto:${user.email}`}
                          className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                          title="Envoyer un email"
                        >
                          <Mail size={18} />
                        </a>

                        {activeTab === 'followers' && (
                          <button
                            onClick={() => handleRemoveFollower(user.id, `${user.firstName} ${user.lastName}`)}
                            disabled={isProcessing}
                            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm font-medium"
                          >
                            {isProcessing ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <>
                                <UserMinus size={16} />
                                <span className="hidden sm:inline">Retirer</span>
                              </>
                            )}
                          </button>
                        )}

                        {(activeTab === 'following' || activeTab === 'friends') && (
                          <button
                            onClick={() => handleUnfollow(user.id, `${user.firstName} ${user.lastName}`)}
                            disabled={isProcessing}
                            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm font-medium"
                          >
                            {isProcessing ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <>
                                <UserCheck size={16} />
                                <span className="hidden sm:inline">Abonné</span>
                              </>
                            )}
                          </button>
                        )}

                        {activeTab === 'suggestions' && (
                          <button
                            onClick={() => handleFollow(user.id)}
                            disabled={isProcessing || isFollowing}
                            className={`px-4 py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2 text-sm font-medium ${
                              isFollowing
                                ? 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            {isProcessing ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : isFollowing ? (
                              <>
                                <UserCheck size={16} />
                                <span className="hidden sm:inline">Demande envoyée</span>
                              </>
                            ) : (
                              <>
                                <UserPlus size={16} />
                                <span className="hidden sm:inline">Suivre</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer info */}
        {filteredAndSortedData.length > 0 && (
          <div className="mt-4 text-center text-sm text-gray-500 dark:text-gray-400">
            Affichage de {filteredAndSortedData.length} résultat{filteredAndSortedData.length > 1 ? 's' : ''}
            {searchQuery && ` pour "${searchQuery}"`}
          </div>
        )}
      </div>
    </div>
  );
}