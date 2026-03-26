// app/403/page.tsx
'use client';

import { useRouter } from 'next/navigation';
import { ShieldAlert, Home, ArrowLeft } from 'lucide-react';

export default function AccessDeniedPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-8 max-w-md w-full text-center shadow-2xl">
        <div className="w-24 h-24 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
          <ShieldAlert className="h-12 w-12 text-red-600 dark:text-red-400" />
        </div>
        
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">403</h1>
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-3">
          Accès Refusé11
        </h2>
        
        <p className="text-gray-600 dark:text-gray-400 mb-2">
          Vous n'avez pas les permissions nécessaires pour accéder à cette page.
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-500 mb-8">
          Si vous pensez qu'il s'agit d'une erreur, contactez votre administrateur.
        </p>
        
        <div className="flex flex-col gap-3">
          <button
            onClick={() => router.back()}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 font-medium"
          >
            <ArrowLeft size={18} />
            Page précédente
          </button>
          
          <button
            onClick={() => router.push('/home')}
            className="w-full px-6 py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors flex items-center justify-center gap-2 font-medium"
          >
            <Home size={18} />
            Retour à l'accueil
          </button>
        </div>
      </div>
    </div>
  );
}