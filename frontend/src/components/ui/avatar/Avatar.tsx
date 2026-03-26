// components/ui/avatar/Avatar.tsx
'use client';

import { useState, useMemo } from 'react';

interface AvatarProps {
  src: string;
  alt: string;
  size?: 'small' | 'medium' | 'large' | 'xlarge' | 'xxlarge';
  status?: 'online' | 'offline' | 'away' | 'busy' | null;
  isOnline?: boolean; // New: direct online status
  lastSeenAt?: Date | string | null; // New: last seen timestamp
  className?: string;
  onClick?: () => void;
  fallbackSrc?: string; // New prop for fallback image
}

export default function Avatar({ 
  src, 
  alt, 
  size = 'medium', 
  status = null,
  isOnline,
  lastSeenAt,
  className = '',
  onClick,
  fallbackSrc = '/images/user/profile.jpg' // Default fallback image
}: AvatarProps) {
  const [imgError, setImgError] = useState(false);

  // Determine status based on isOnline and lastSeenAt
  const determinedStatus = useMemo(() => {
    // If explicit status is provided, use it
    if (status) return status;
    
    // If isOnline is explicitly false, show offline
    if (isOnline === false) return 'offline';
    
    // If isOnline is true, show online
    if (isOnline === true) return 'online';
    
    // If lastSeenAt is provided, calculate status based on time
    if (lastSeenAt) {
      const lastSeen = new Date(lastSeenAt);
      const now = new Date();
      const diffInMinutes = (now.getTime() - lastSeen.getTime()) / (1000 * 60);
      const diffInHours = diffInMinutes / 60;
      
      // Online if seen in the last 5 minutes
      if (diffInMinutes < 1) return 'online';
      
      // Away if seen in the last hour
      if (diffInMinutes < 60) return 'away';
      
      // Busy if seen in the last 4 hours
      if (diffInHours < 4) return 'busy';
      
      // Offline otherwise
      return 'offline';
    }
    
    // Default to offline if no information
    return 'offline';
  }, [status, isOnline, lastSeenAt]);

  const sizeClasses = {
    small: 'w-8 h-8',
    medium: 'w-12 h-12',
    large: 'w-16 h-16',
    xlarge: 'w-24 h-24',
    xxlarge: 'w-32 h-32',
  };

  const statusColors = {
    online: 'bg-green-500',
    offline: 'bg-gray-400',
    away: 'bg-yellow-500',
    busy: 'bg-red-500',
  };

  const statusSizes = {
    small: 'w-2 h-2',
    medium: 'w-3 h-3',
    large: 'w-4 h-4',
    xlarge: 'w-5 h-5',
    xxlarge: 'w-6 h-6',
  };

  const getInitials = () => {
    if (!alt) return '?';
    return alt
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className={`relative inline-block ${onClick ? 'cursor-pointer' : ''}`} onClick={onClick}>
      <div className={`${sizeClasses[size]} rounded-full overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white font-bold shadow-md ${className}`}>
        {!imgError && src ? (
          <img
            src={src}
            alt={alt}
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
          />
        ) : fallbackSrc ? (
          <img
            src={fallbackSrc}
            alt={alt}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className={`${
            size === 'small' ? 'text-xs' :
            size === 'medium' ? 'text-sm' :
            size === 'large' ? 'text-base' :
            size === 'xlarge' ? 'text-xl' :
            'text-2xl'
          }`}>
            {getInitials()}
          </span>
        )}
      </div>
      
      {determinedStatus && (
        <div className={`absolute bottom-0 right-0 ${statusSizes[size]} ${statusColors[determinedStatus]} rounded-full border-2 border-white dark:border-gray-900`} />
      )}
    </div>
  );
}