// components/public-profile/UserProfileHeader.tsx - Avec système de follow
'use client';

import { useState, useEffect } from 'react';
import { Heart, MessageCircle, Eye, Mail, UserPlus, UserCheck, UserMinus, Loader2 } from 'lucide-react';
import Avatar from '../ui/avatar/Avatar';
import { followService, FollowStatus } from '../../../services/follow.service';
import { fetchProfileImage } from '../../../services/auth.service';
interface UserProfileHeaderProps {
  user: {
    id: string;
    firstName: string;
    lastName: string;
    profileImage?: string;
    role: string;
    department: string;
    email?: string;
    isOnline?: boolean;
    lastSeenAt?: Date | string | null;
  };
  stats: {
    totalArticles: number;
    totalLikes: number;
    totalComments: number;
    totalViews: number;
  };
  currentUserId?: number | null;
  followersCount?: number;
  followingCount?: number;
  friendsCount?: number;
  onFollowersClick?: () => void;
  onFollowingClick?: () => void;
  onFriendsClick?: () => void;
  hideUnfollow?: boolean; // Hide "Ne plus suivre" option
}

// Local UI state type (different from backend FollowStatus)
type FollowUIStatus = 'not-following' | 'pending' | 'following' | 'mutual';

export default function UserProfileHeader({ 
  user, 
  stats, 
  currentUserId,
  followersCount: propFollowersCount = 0,
  followingCount: propFollowingCount = 0,
  friendsCount: propFriendsCount = 0,
  onFollowersClick,
  onFollowingClick,
  onFriendsClick,
  hideUnfollow = false
}: UserProfileHeaderProps) {
  const [followStatus, setFollowStatus] = useState<FollowUIStatus>('not-following');
  const [followersCount, setFollowersCount] = useState(propFollowersCount);
  const [followingCount, setFollowingCount] = useState(propFollowingCount);
  const [loading, setLoading] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);

  const isCurrentUser = currentUserId?.toString() === user.id;

  // Fetch profile image with authentication (comme dans ArticleCard.tsx)
  useEffect(() => {
    if (user.id) {
      fetchProfileImage(user.id).then((url: string | null) => {
        if (url) setProfileImageUrl(url);
      });
    }
    
    return () => {
      if (profileImageUrl) {
        URL.revokeObjectURL(profileImageUrl);
      }
    };
  }, [user.id]);

  useEffect(() => {
    if (!isCurrentUser && currentUserId) {
      loadFollowStatus();
      loadFollowStats();
    }
  }, [user.id, currentUserId, isCurrentUser]);

  const loadFollowStatus = async () => {
    try {
      const response = await followService.isFollowing(parseInt(user.id));
      
      // Use the status directly from API response
      switch (response.status) {
        case FollowStatus.ACCEPTED:
          // Vérifier si c'est mutuel
          const userFollowers = await followService.getUserFollowers(parseInt(user.id));
          const isMutual = userFollowers.some(f => f.id === currentUserId);
          setFollowStatus(isMutual ? 'mutual' : 'following');
          break;
        
        case FollowStatus.PENDING:
          setFollowStatus('pending');
          break;
        
        case FollowStatus.REJECTED:
        default:
          setFollowStatus('not-following');
          break;
      }
    } catch (err) {
      console.error('Erreur chargement statut follow:', err);
      setFollowStatus('not-following');
    }
  };

  const loadFollowStats = async () => {
    try {
      const statsData = await followService.getUserFollowStats(parseInt(user.id));
      setFollowersCount(statsData.followersCount);
      setFollowingCount(statsData.followingCount);
    } catch (err) {
      console.error('Erreur chargement stats follow:', err);
    }
  };

  const handleFollow = async () => {
    if (!currentUserId) {
      alert('Veuillez vous connecter pour suivre cet utilisateur');
      return;
    }

    setLoading(true);
    try {
      await followService.sendFollowRequest(parseInt(user.id));
      setFollowStatus('pending');
      showToast('Demande envoyée', 'success');
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de l\'envoi de la demande', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    setLoading(true);
    try {
      await followService.cancelFollowRequest(parseInt(user.id));
      setFollowStatus('not-following');
      showToast('Demande annulée', 'success');
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de l\'annulation', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUnfollow = async () => {
    if (!confirm(`Voulez-vous ne plus suivre ${user.firstName} ${user.lastName} ?`)) return;
    
    setLoading(true);
    try {
      await followService.unfollow(parseInt(user.id));
      setFollowStatus('not-following');
      setFollowersCount(prev => Math.max(0, prev - 1));
      showToast('Vous ne suivez plus cet utilisateur', 'success');
      setShowOptions(false);
    } catch (err: any) {
      showToast(err.message || 'Erreur lors du unfollow', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    // Simple toast notification - vous pouvez améliorer avec une lib comme react-hot-toast
    const toast = document.createElement('div');
    toast.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-xl text-white ${
      type === 'success' ? 'bg-green-600' : 'bg-red-600'
    }`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  };

  const getFollowButton = () => {
    if (isCurrentUser) return null;

    if (loading) {
      return (
        <button
          disabled
          className="px-4 py-2 bg-gray-400 text-white rounded-lg cursor-not-allowed flex items-center gap-2"
        >
          <Loader2 size={16} className="animate-spin" />
          <span className="text-sm font-medium">Chargement...</span>
        </button>
      );
    }

    switch (followStatus) {
      case 'not-following':
        return (
          <button
            onClick={handleFollow}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-md"
          >
            <UserPlus size={16} />
            <span className="text-sm font-medium">Suivre</span>
          </button>
        );

      case 'pending':
        return (
          <button
            onClick={handleCancelRequest}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex items-center gap-2"
          >
            <Loader2 size={16} />
            <span className="text-sm font-medium">Demande envoyée</span>
          </button>
        );

      case 'following':
        return (
          <div className="relative">
            <button
              onClick={() => !hideUnfollow && setShowOptions(!showOptions)}
              className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 border border-gray-300 dark:border-gray-600"
            >
              <UserCheck size={16} />
              <span className="text-sm font-medium">Abonné</span>
            </button>
            {showOptions && !hideUnfollow && (
              <div className="absolute top-full mt-2 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 py-2 w-48 z-10">
                <button
                  onClick={handleUnfollow}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2"
                >
                  <UserMinus size={16} />
                  <span>Ne plus suivre</span>
                </button>
              </div>
            )}
          </div>
        );

      case 'mutual':
        return (
          <div className="relative">
            <button
              onClick={() => !hideUnfollow && setShowOptions(!showOptions)}
              className="px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors flex items-center gap-2 border border-blue-300 dark:border-blue-700"
            >
              <UserCheck size={16} />
              <span className="text-sm font-medium">Amis</span>
            </button>
            {showOptions && !hideUnfollow && (
              <div className="absolute top-full mt-2 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 py-2 w-48 z-10">
                <button
                  onClick={handleUnfollow}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2"
                >
                  <UserMinus size={16} />
                  <span>Ne plus suivre</span>
                </button>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="mb-8">
      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Avatar avec statut en ligne */}
        <div className="flex-shrink-0">
          <Avatar
            src={profileImageUrl || ''}
            alt={`${user.firstName} ${user.lastName}`}
            size="xxlarge"
            isOnline={user.isOnline}
            lastSeenAt={user.lastSeenAt}
          />
        </div>

        {/* Informations principales */}
        <div className="flex-1">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {user.firstName} {user.lastName}
              </h1>
              
              <p className="text-lg text-gray-600 dark:text-gray-400">
                {user.role} • {user.department}
              </p>
            </div>

            {/* Bouton Follow/Unfollow */}
            <div className="flex gap-2">
              {getFollowButton()}
              {user.email && (
                <a
                  href={`mailto:${user.email}`}
                  className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors flex items-center gap-2 border border-gray-300 dark:border-gray-600"
                  title="Envoyer un email"
                >
                  <Mail size={16} />
                </a>
              )}
            </div>
          </div>

          {/* Badges et Stats Follow */}
          <div className="flex flex-wrap gap-2 mb-4">
            {user.department && (
              <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-sm font-medium rounded-full">
                {user.department}
              </span>
            )}
            <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-sm font-medium rounded-full">
              {stats.totalArticles} article{stats.totalArticles !== 1 ? 's' : ''}
            </span>
            
            {/* Stats Follow - Style Instagram - CLIQUABLES */}
            {!isCurrentUser && (
              <>
                <button 
                  onClick={onFollowersClick}
                  className="px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 text-sm font-medium rounded-full hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors"
                >
                  <span className="font-bold">{followersCount}</span> abonné{followersCount !== 1 ? 's' : ''}
                </button>
                <button 
                  onClick={onFollowingClick}
                  className="px-3 py-1 bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-400 text-sm font-medium rounded-full hover:bg-pink-200 dark:hover:bg-pink-900/50 transition-colors"
                >
                  <span className="font-bold">{followingCount}</span> abonnement{followingCount !== 1 ? 's' : ''}
                </button>
                {propFriendsCount > 0 && (
                  <button 
                    onClick={onFriendsClick}
                    className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-sm font-medium rounded-full hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors"
                  >
                    <span className="font-bold">{propFriendsCount}</span> ami{propFriendsCount !== 1 ? 's' : ''}
                  </button>
                )}
              </>
            )}
          </div>

          {/* Stats rapides */}
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
              <Heart size={16} />
              <span>{stats.totalLikes} likes</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
              <MessageCircle size={16} />
              <span>{stats.totalComments} commentaires</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
              <Eye size={16} />
              <span>{stats.totalViews.toLocaleString()} vues</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}