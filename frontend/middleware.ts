// /home/pfe2026/Desktop/PfeProject/frontend/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';


export async function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const path = request.nextUrl.pathname;

  // Routes protégées pour ADMIN uniquement
  const adminOnlyRoutes = [
    '/users', 
    '/admin', 
    '/categories',  // Page de gestion des catégories
    '/tags', 
    '/settings', 
    '/statistics'
  ];
  
  if (adminOnlyRoutes.some(route => path.startsWith(route))) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      
      if (payload.role !== 'ADMIN') {
        // ✅ Redirection vers la belle page 403
        return NextResponse.redirect(new URL('/error-403', request.url));
      }
    } catch (error) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/users/:path*', 
    '/admin/:path*', 
    '/categories/:path*',  // Protège /categories et ses sous-routes
    '/tags/:path*', 
    '/settings/:path*', 
    '/statistics/:path*'
  ],
};