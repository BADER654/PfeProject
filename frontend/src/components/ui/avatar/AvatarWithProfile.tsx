// components/ui/avatar/AvatarWithProfile.tsx
'use client';

import { useState, useEffect } from 'react';
import Avatar from './Avatar';
import { fetchProfileImage } from '../../../../services/auth.service';

interface AvatarWithProfileProps {
  userId: number | string;
  alt: string;
  size?: 'small' | 'medium' | 'large' | 'xlarge' | 'xxlarge';
  status?: 'online' | 'offline' | 'away' | 'busy' | null;
  className?: string;
  onClick?: () => void;
  fallbackSrc?: string;
}

export default function AvatarWithProfile({ 
  userId, 
  alt, 
  size = 'medium', 
  status = null,
  className = '',
  onClick,
  fallbackSrc
}: AvatarWithProfileProps) {
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchProfileImage(userId).then((url: string | null) => {
      setProfileImageUrl(url);
      setLoading(false);
    });

    return () => {
      if (profileImageUrl) {
        URL.revokeObjectURL(profileImageUrl);
      }
    };
  }, [userId]);

  // Show loading state or fallback while fetching
  if (loading || !profileImageUrl) {
    return (
      <Avatar 
        src={fallbackSrc || ''} 
        alt={alt} 
        size={size} 
        status={status} 
        className={className}
        onClick={onClick}
      />
    );
  }

  return (
    <Avatar 
      src={profileImageUrl} 
      alt={alt} 
      size={size} 
      status={status} 
      className={className}
      onClick={onClick}
    />
  );
}
