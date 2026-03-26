'use client';

import { useState, useEffect } from 'react';
import { fetchProfileImage } from '../../../services/auth.service';

interface ProfileImageProps {
  userId: number;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
}

export default function ProfileImage({ userId, alt, className = '', fallback }: ProfileImageProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (userId) {
      fetchProfileImage(userId).then((url: string | null) => {
        if (url) setImageUrl(url);
      });
    }

    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [userId]);

  if (!imageUrl) {
    return fallback || (
      <div className={`bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center ${className}`}>
        <span className="text-white font-bold">
          {alt.split(' ').map(n => n[0]).join('').toUpperCase()}
        </span>
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={alt}
      className={className}
    />
  );
}
