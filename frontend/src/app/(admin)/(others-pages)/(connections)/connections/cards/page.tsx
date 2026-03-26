// app/(admin)/(others-pages)/connections/cards/page.tsx - VERSION CARTES
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Users, UserCheck, UserPlus, Search, X, Loader2, Mail, 
  ChevronLeft, UserMinus, Heart, TrendingUp, Grid, List
} from 'lucide-react';
import Avatar from '@/components/ui/avatar/Avatar';
import { followService , FollowRelationshipDto, FollowStatsDto} from '../../../../../../../services/follow.service';

type TabType = 'followers' | 'following' | 'friends' | 'suggestions';
type ViewType = 'grid' | 'list';

export default function ConnectionsPageCards() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('followers');
  const [viewType, setViewType] = useState<ViewType>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'date'>('date');
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  
  const [followers, setFollowers] = useState<FollowRelationshipDto[]>([]);
  const [following, setFollowing] = useState<FollowRelationshipDto[]>([]);
  const [friends, setFriends] = useState<FollowRelationshipDto[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [stats, setStats] = useState<FollowStatsDto | null>(null);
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
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async (userId: number) => {
    setProcessingIds(prev => new Set(prev).add(userId));
    try {
      await followService.sendFollowRequest(userId);
      setFollowStates(prev => ({ ...prev, [userId]: true }));
      showToast('Demande envoyée ✓', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  const handleUnfollow = async (userId: number, userName: string) => {
    if (!confirm(`Ne plus suivre ${userName} ?`)) return;
    setProcessingIds(prev => new Set(prev).add(userId));
    try {
      await followService.unfollow(userId);
      setFollowing(prev => prev.filter(u => u.id !== userId));
      setFriends(prev => prev.filter(u => u.id !== userId));
      showToast('Vous ne suivez plus cet utilisateur', 'success');
      await loadAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  const handleRemoveFollower = async (userId: number, userName: string) => {
    if (!confirm(`Retirer ${userName} ?`)) return;
    setProcessingIds(prev => new Set(prev).add(userId));
    try {
      await followService.removeFollower(userId);
      setFollowers(prev => prev.filter(u => u.id !== userId));
      setFriends(prev => prev.filter(u => u.id !== userId));
      showToast('Abonné retiré', 'success');
      await loadAllData();
    } catch (err: any) {
      showToast(err.message, 'error');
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
    toast.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-xl text-white ${
      type === 'success' ? 'bg-green-600' : 'bg-red-600'
    }`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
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

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      data = data.filter(user => 
        `${user.firstName} ${user.lastName}`.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query)
      );
    }

    return [...data].sort((a, b) => {
      if (sortBy === 'name') {
        return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
      }
      if (sortBy === 'date' && a.followedAt && b.followedAt) {
        return new Date(b.followedAt).getTime() - new Date(a.followedAt).getTime();
      }
      return 0;
    });
  }, [activeTab, followers, following, friends, suggestions, searchQuery, sortBy]);

  const tabs = [
    { id: 'followers' as TabType, label: 'Abonnés', icon: Users, count: stats?.followersCount || 0 },
    { id: 'following' as TabType, label: 'Abonnements', icon: UserCheck, count: stats?.followingCount || 0 },
    { id: 'friends' as TabType, label: 'Amis', icon: Heart, count: stats?.friendsCount || 0 },
    { id: 'suggestions' as TabType, label: 'Suggestions', icon: TrendingUp, count: suggestions.length },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <Loader2 className="h-16 w-16 animate-spin text-blue-600" />
      </div>
    );
  }

  const UserCard = ({ user }: { user: any }) => {
    const isProcessing = processingIds.has(user.id);
    const isFollowing = followStates[user.id];
    const isFriend = friends.some(f => f.id === user.id);

    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 hover:shadow-lg transition-all">
        <div className="flex flex-col items-center text-center">
          <button onClick={() => router.push(`/profile/${user.id}`)} className="mb-4">
            <Avatar
              src={user.profileImage || ''}
              alt={`${user.firstName} ${user.lastName}`}
              size="xlarge"
            />
          </button>

          <button
            onClick={() => router.push(`/profile/${user.id}`)}
            className="mb-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <h3 className="font-semibold text-gray-900 dark:text-white text-lg">
              {user.firstName} {user.lastName}
            </h3>
          </button>

          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3 truncate w-full">
            {user.email}
          </p>

          {isFriend && (
            <span className="mb-3 px-3 py-1 bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-400 text-xs font-medium rounded-full">
              ❤️ Ami
            </span>
          )}

          {activeTab === 'suggestions' && (user as any).mutualFriendsCount > 0 && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">
              {(user as any).mutualFriendsCount} ami{(user as any).mutualFriendsCount > 1 ? 's' : ''} en commun
            </p>
          )}

          {user.followedAt && activeTab !== 'suggestions' && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
              Depuis {new Date(user.followedAt).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}
            </p>
          )}

          <div className="flex gap-2 w-full mt-auto">
            <a
              href={`mailto:${user.email}`}
              className="flex-1 px-3 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Mail size={16} />
            </a>

            {activeTab === 'followers' && (
              <button
                onClick={() => handleRemoveFollower(user.id, `${user.firstName} ${user.lastName}`)}
                disabled={isProcessing}
                className="flex-1 px-3 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
              >
                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <UserMinus size={16} />}
                Retirer
              </button>
            )}

            {(activeTab === 'following' || activeTab === 'friends') && (
              <button
                onClick={() => handleUnfollow(user.id, `${user.firstName} ${user.lastName}`)}
                disabled={isProcessing}
                className="flex-1 px-3 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
              >
                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <UserCheck size={16} />}
                Abonné
              </button>
            )}

            {activeTab === 'suggestions' && (
              <button
                onClick={() => handleFollow(user.id)}
                disabled={isProcessing || isFollowing}
                className={`flex-1 px-3 py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm font-medium ${
                  isFollowing
                    ? 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : 
                 isFollowing ? <UserCheck size={16} /> : <UserPlus size={16} />}
                {isFollowing ? 'Envoyé' : 'Suivre'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="mx-auto max-w-7xl px-4 py-8">
        
        <div className="mb-8">
          <button onClick={() => router.back()} className="mb-4 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300">
            <ChevronLeft size={20} />
            Retour
          </button>

          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Mes Connexions</h1>
              <p className="text-gray-600 dark:text-gray-400">
                {stats?.followersCount || 0} abonnés · {stats?.followingCount || 0} abonnements · {stats?.friendsCount || 0} amis
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setViewType('grid')}
                className={`p-2 rounded-lg transition-colors ${viewType === 'grid' ? 'bg-blue-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'}`}
              >
                <Grid size={20} />
              </button>
              <button
                onClick={() => setViewType('list')}
                className={`p-2 rounded-lg transition-colors ${viewType === 'list' ? 'bg-blue-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'}`}
              >
                <List size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <Icon size={18} />
                {tab.label}
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  activeTab === tab.id ? 'bg-white/20' : 'bg-gray-200 dark:bg-gray-700'
                }`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Sort */}
        <div className="flex gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher..."
              className="pl-10 pr-10 py-2.5 w-full bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X className="h-4 w-4 text-gray-400" />
              </button>
            )}
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-4 py-2.5 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg"
          >
            <option value="date">Plus récents</option>
            <option value="name">Nom (A-Z)</option>
          </select>
        </div>

        {/* Grid/List */}
        {filteredAndSortedData.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-xl">
            <Users className="mx-auto mb-4 text-gray-400" size={48} />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {searchQuery ? 'Aucun résultat' : 'Aucune connexion'}
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              {searchQuery ? 'Essayez un autre terme' : 'Commencez à suivre des personnes'}
            </p>
          </div>
        ) : (
          <div className={viewType === 'grid' 
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' 
            : 'space-y-4'
          }>
            {filteredAndSortedData.map((user) => (
              <UserCard key={user.id} user={user} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}