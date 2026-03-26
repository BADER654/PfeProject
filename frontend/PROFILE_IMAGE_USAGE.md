# Profile Image Integration Guide

This guide explains how to use the profile image functionality across your Next.js frontend project.

## Backend Endpoint

Your backend has this endpoint:
```
GET http://localhost:3000/api/users/profile-image/:id
```

This endpoint returns the actual image file (JPEG/PNG) for a user's profile picture.

## Frontend Implementation

### 1. Core Service Function (`services/auth.service.ts`)

The main function to fetch profile images:

```typescript
import { fetchProfileImage, useProfileImage } from '../../services/auth.service';
```

#### **Option A: Using the async function**
```typescript
// In useEffect or event handlers
useEffect(() => {
  const loadImage = async () => {
    const imageUrl = await fetchProfileImage(userId);
    if (imageUrl) {
      setProfileImageUrl(imageUrl);
    }
  };
  loadImage();
}, [userId]);
```

#### **Option B: Using the React Hook** (Recommended)
```typescript
// In your component
const { imageUrl, loading } = useProfileImage(userId);

return (
  <img 
    src={imageUrl || '/fallback.jpg'} 
    alt="Profile" 
  />
);
```

### 2. Using AvatarWithProfile Component (Recommended)

The easiest way is to use the `AvatarWithProfile` component which handles everything automatically:

```tsx
import AvatarWithProfile from '@/components/ui/avatar/AvatarWithProfile';

export default function UserCard({ userId, userName }) {
  return (
    <div>
      <AvatarWithProfile 
        userId={userId}
        alt={userName}
        size="medium"
        status="online"
      />
    </div>
  );
}
```

**Props:**
- `userId`: number | string - Required. The user's ID
- `alt`: string - Required. User's name for alt text
- `size`: 'small' | 'medium' | 'large' | 'xlarge' | 'xxlarge' - Optional
- `status`: 'online' | 'offline' | 'away' | 'busy' | null - Optional
- `className`: string - Optional. Additional CSS classes
- `onClick`: () => void - Optional. Click handler
- `fallbackSrc`: string - Optional. Fallback image URL

### 3. Using ProfileImage Component

For more control, use the `ProfileImage` component:

```tsx
import ProfileImage from '@/components/ui/ProfileImage';

export default function UserProfile({ userId, userName }) {
  return (
    <ProfileImage 
      userId={userId}
      alt={userName}
      className="w-32 h-32 rounded-full object-cover"
      fallback={
        <div className="w-32 h-32 rounded-full bg-gray-300 flex items-center justify-center">
          <span>{userName.charAt(0)}</span>
        </div>
      }
    />
  );
}
```

### 4. Manual Implementation in Components

If you need custom implementation:

```tsx
'use client';

import { useState, useEffect } from 'react';
import { fetchProfileImage } from '../../services/auth.service';

export default function UserAvatar({ userId }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchProfileImage(userId).then((url: string | null) => {
      setImageUrl(url);
      setLoading(false);
    });

    // Cleanup: revoke blob URL to prevent memory leaks
    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [userId]);

  if (loading) {
    return <div className="animate-pulse w-12 h-12 rounded-full bg-gray-300" />;
  }

  if (!imageUrl) {
    return <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">?</div>;
  }

  return (
    <img 
      src={imageUrl} 
      alt="User profile" 
      className="w-12 h-12 rounded-full object-cover"
    />
  );
}
```

## Examples Across Different Components

### Example 1: User Dropdown (Header)
```tsx
// src/components/header/UserDropdown.tsx
import { fetchCurrentUser, fetchProfileImage } from '../../../services/auth.service';

export default function UserDropdown() {
  const [user, setUser] = useState<any>(null);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchCurrentUser().then((userData) => {
      setUser(userData);
      if (userData?.id) {
        fetchProfileImage(userData.id).then((url: string | null) => {
          if (url) setProfileImageUrl(url);
        });
      }
    });

    return () => {
      if (profileImageUrl) {
        URL.revokeObjectURL(profileImageUrl);
      }
    };
  }, []);

  return (
    <Avatar
      src={profileImageUrl || "/images/user/profile.jpg"}
      alt={user?.firstName || "User"}
      size="medium"
    />
  );
}
```

### Example 2: Users Table
```tsx
// src/components/tables/UsersTable.tsx
import { fetchProfileImage } from '../../../services/auth.service';

export default function UsersTable({ users }) {
  const [profileImages, setProfileImages] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadProfileImages = async () => {
      const images: Record<string, string> = {};
      
      for (const user of users) {
        if (user.avatar) {
          const imageUrl = await fetchProfileImage(user.id);
          if (imageUrl) {
            images[user.id] = imageUrl;
          }
        }
      }
      
      setProfileImages(images);
    };
    
    loadProfileImages();
  }, [users]);

  return (
    <table>
      <tbody>
        {users.map(user => (
          <tr key={user.id}>
            <td>
              <div className="w-10 h-10 rounded-full overflow-hidden">
                {profileImages[user.id] ? (
                  <img src={profileImages[user.id]} alt={user.name} />
                ) : (
                  <div className="bg-blue-600 text-white flex items-center justify-center">
                    {user.name.charAt(0)}
                  </div>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

### Example 3: Profile Settings
```tsx
// src/components/settings/ProfileTab.tsx
import { fetchProfileImage } from '../../../services/auth.service';

export default function ProfileTab() {
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const userId = currentUser?.id;

  useEffect(() => {
    if (userId) {
      fetchProfileImage(userId).then((url: string | null) => {
        if (url) setProfileImageUrl(url);
      });
    }
    
    return () => {
      if (profileImageUrl) {
        URL.revokeObjectURL(profileImageUrl);
      }
    };
  }, [userId]);

  const getProfileImageUrl = () => {
    return profileImageUrl || '/images/user/profile.jpg';
  };

  return (
    <img src={getProfileImageUrl()} alt="Profile" />
  );
}
```

### Example 4: Top Contributors
```tsx
// src/components/users/Topcontributors.tsx
import { fetchProfileImage } from '../../../services/auth.service';

export default function TopContributors() {
  const [profileImages, setProfileImages] = useState<Record<number, string>>({});

  useEffect(() => {
    if (data?.contributors) {
      const loadImages = async () => {
        const images: Record<number, string> = {};
        
        await Promise.all(
          data.contributors.map(async (contributor) => {
            const url = await fetchProfileImage(contributor.userId);
            if (url) {
              images[contributor.userId] = url;
            }
          })
        );
        
        setProfileImages(images);
      };
      
      loadImages();
    }
  }, [data?.contributors]);

  return (
    <div>
      {data?.contributors.map(contributor => (
        <div key={contributor.userId}>
          <img 
            src={profileImages[contributor.userId] || '/fallback.jpg'} 
            alt={contributor.fullName}
          />
        </div>
      ))}
    </div>
  );
}
```

## Best Practices

### 1. Memory Management
Always clean up blob URLs to prevent memory leaks:

```typescript
useEffect(() => {
  return () => {
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl);
    }
  };
}, [imageUrl]);
```

### 2. Loading States
Show loading indicators while fetching images:

```typescript
if (loading) {
  return <div className="animate-pulse w-12 h-12 rounded-full bg-gray-300" />;
}
```

### 3. Error Handling
Always provide fallback options:

```typescript
if (!imageUrl) {
  return (
    <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center text-white font-bold">
      {userName.charAt(0).toUpperCase()}
    </div>
  );
}
```

### 4. Authentication
The `fetchProfileImage` function automatically includes the auth token from localStorage. Make sure users are authenticated before calling it.

### 5. Performance
For multiple users (like in tables), load all images in parallel:

```typescript
await Promise.all(
  users.map(async (user) => {
    const url = await fetchProfileImage(user.id);
    if (url) images[user.id] = url;
  })
);
```

## Common Issues & Solutions

### Issue: Image not loading
**Solution:** Check if the user has an avatar property and ensure authentication token exists.

### Issue: Memory leak warnings
**Solution:** Always revoke blob URLs in useEffect cleanup.

### Issue: 404 errors
**Solution:** Provide fallback images and handle errors gracefully.

### Issue: Slow loading
**Solution:** Use Promise.all for batch loading and show skeleton loaders.

## Summary

- ✅ Use `AvatarWithProfile` for simplest integration
- ✅ Use `useProfileImage` hook for custom implementations
- ✅ Use `fetchProfileImage` for manual control
- ✅ Always clean up blob URLs with `URL.revokeObjectURL()`
- ✅ Provide fallback images for error states
- ✅ Show loading states during fetch

## Files Reference

- Service: `/services/auth.service.ts`
- Avatar Component: `/src/components/ui/avatar/AvatarWithProfile.tsx`
- Profile Image Component: `/src/components/ui/ProfileImage.tsx`
- Backend Endpoint: `http://localhost:3000/api/users/profile-image/:id`
