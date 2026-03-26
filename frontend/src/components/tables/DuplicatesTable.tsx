// components/tables/DuplicatesTable.tsx
'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Eye, MoreVertical, ChevronLeft, ChevronRight, ArrowUpDown,
  Loader2, CheckCircle, XCircle, Copy, AlertTriangle, User,
  Tag, FolderOpen, Calendar, BarChart2, Link2
} from 'lucide-react';
import { DuplicateArticle } from '@/app/(admin)/(others-pages)/(rejected)/rejected/duplicated/page';
import { fetchProfileImage } from '../../../services/auth.service';

interface DuplicatesTableProps {
  articles: DuplicateArticle[];
  onRefresh: () => void;
  title?: string;
  description?: string;
}

type SortKey = 'title' | 'duplicateScore' | 'author' | 'category' | 'createdAt';

export default function DuplicatesTable({
  articles: initialArticles,
  onRefresh,
  title = 'Articles Rejetés — Doublons',
  description = 'Articles rejetés en raison de similarité avec des articles existants',
}: DuplicatesTableProps) {
  const router = useRouter();
  const [articles, setArticles] = useState(initialArticles);
  const [search, setSearch] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'asc' | 'desc' } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [menuPosition, setMenuPosition] = useState<'top' | 'bottom'>('bottom');
  const [loading, setLoading] = useState<Record<number, boolean>>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [expandedSimilarId, setExpandedSimilarId] = useState<number | null>(null);
  const [profileImages, setProfileImages] = useState<Record<number, string>>({});
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setArticles(initialArticles); }, [initialArticles]);

  // Charger les images de profil pour chaque article (comme dans ArticleCard.tsx)
  useEffect(() => {
    const loadProfileImages = async () => {
      const images: Record<number, string> = {};
      
      await Promise.all(
        initialArticles.map(async (article) => {
          if (article.author?.id) {
            try {
              const imageUrl = await fetchProfileImage(article.author.id);
              if (imageUrl) {
                images[article.author.id] = imageUrl;
              }
            } catch (error) {
              console.error(`Erreur chargement image pour ${article.author.name}:`, error);
            }
          }
        })
      );
      
      setProfileImages(images);
    };
    
    loadProfileImages();
  }, [initialArticles]);

  // Cleanup des URLs blob quand le composant est démonté
  useEffect(() => {
    return () => {
      Object.values(profileImages).forEach((imageUrl) => {
        if (imageUrl) {
          URL.revokeObjectURL(imageUrl);
        }
      });
    };
  }, [profileImages]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleMenuOpen = (articleId: number, index: number) => {
    setMenuPosition(index >= 5 ? 'top' : 'bottom');
    setOpenMenuId(openMenuId === articleId ? null : articleId);
  };

  const handleViewArticle = (id: number) => {
    router.push(`/articles/${id}`);
    setOpenMenuId(null);
  };

  const handleCopyRejectionReason = (reason: string) => {
    navigator.clipboard.writeText(reason);
    showToast('✅ Raison copiée dans le presse-papiers', 'success');
    setOpenMenuId(null);
  };

  // ── Filtering ──────────────────────────────────────────────────────────────
  const filteredArticles = useMemo(() => {
    if (!search.trim()) return articles;
    const s = search.toLowerCase();
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(s) ||
        a.author?.name.toLowerCase().includes(s) ||
        a.author?.email.toLowerCase().includes(s) ||
        a.category?.name.toLowerCase().includes(s) ||
        a.tags.some((t) => t.toLowerCase().includes(s))
    );
  }, [articles, search]);

  // ── Sorting ────────────────────────────────────────────────────────────────
  const sortedArticles = useMemo(() => {
    if (!sortConfig) return filteredArticles;
    return [...filteredArticles].sort((a, b) => {
      let aVal: any, bVal: any;
      switch (sortConfig.key) {
        case 'title':       aVal = a.title;            bVal = b.title; break;
        case 'duplicateScore': aVal = a.duplicateScore; bVal = b.duplicateScore; break;
        case 'author':      aVal = a.author?.name ?? ''; bVal = b.author?.name ?? ''; break;
        case 'category':    aVal = a.category?.name ?? ''; bVal = b.category?.name ?? ''; break;
        case 'createdAt':   aVal = a.createdAt;        bVal = b.createdAt; break;
        default: return 0;
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return sortConfig.direction === 'asc'
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });
  }, [filteredArticles, sortConfig]);

  // ── Pagination ─────────────────────────────────────────────────────────────
  const totalPages = Math.ceil(sortedArticles.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const pageArticles = sortedArticles.slice(startIndex, startIndex + itemsPerPage);
  const displayRows = Array(itemsPerPage).fill(null).map((_, i) => pageArticles[i] ?? null);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const scores = articles.map((a) => a.duplicateScore);
    return {
      total: articles.length,
      avgScore: scores.length ? (scores.reduce((s, v) => s + v, 0) / scores.length) : 0,
      highRisk: articles.filter((a) => a.duplicateScore >= 0.85).length,
      categories: new Set(articles.map((a) => a.category?.name).filter(Boolean)).size,
    };
  }, [articles]);

  const handleSort = (key: SortKey) => {
    if (!sortConfig || sortConfig.key !== key) setSortConfig({ key, direction: 'asc' });
    else if (sortConfig.direction === 'asc') setSortConfig({ key, direction: 'desc' });
    else setSortConfig(null);
  };

  const scoreColor = (score: number) => {
    if (score >= 0.9) return 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/20';
    if (score >= 0.75) return 'text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-900/20';
    return 'text-yellow-600 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-900/20';
  };

  const scoreBar = (score: number) => {
    const pct = Math.round(score * 100);
    const color = score >= 0.9 ? 'bg-red-500' : score >= 0.75 ? 'bg-orange-500' : 'bg-yellow-500';
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden w-16">
          <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
        </div>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${scoreColor(score)}`}>
          {pct}%
        </span>
      </div>
    );
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });

  const renderEmptyRow = (key: number) => (
    <tr key={`empty-${key}`} className="opacity-0 pointer-events-none h-[65px]">
      <td colSpan={8}><div className="invisible">Placeholder</div></td>
    </tr>
  );

  const columns: { key: SortKey; label: string }[] = [
    { key: 'title', label: 'Article' },
    { key: 'author', label: 'Auteur' },
    { key: 'category', label: 'Catégorie' },
    { key: 'duplicateScore', label: 'Score doublon' },
    { key: 'createdAt', label: 'Date' },
  ];

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl animate-slideIn backdrop-blur-sm ${
          toast.type === 'success'
            ? 'bg-green-600/95 border border-green-500'
            : 'bg-red-600/95 border border-red-500'
        } text-white`}>
          {toast.type === 'success' ? <CheckCircle size={22} /> : <XCircle size={22} />}
          <span className="font-medium">{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">{description}</p>
        </div>
        <button
          onClick={onRefresh}
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors self-start"
        >
          <ArrowUpDown size={15} />
          Actualiser
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total doublons', value: stats.total, gradient: 'from-orange-500 to-orange-600', icon: <Copy size={18} /> },
          { label: 'Score moyen', value: `${Math.round(stats.avgScore * 100)}%`, gradient: 'from-yellow-500 to-yellow-600', icon: <BarChart2 size={18} /> },
          { label: 'Haut risque (≥85%)', value: stats.highRisk, gradient: 'from-red-500 to-red-600', icon: <AlertTriangle size={18} /> },
          { label: 'Catégories touchées', value: stats.categories, gradient: 'from-purple-500 to-purple-600', icon: <FolderOpen size={18} /> },
        ].map(({ label, value, gradient, icon }) => (
          <div key={label} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
              <span className={`p-1.5 rounded-lg bg-gradient-to-br ${gradient} text-white`}>{icon}</span>
            </div>
            <p className={`text-3xl font-bold bg-gradient-to-r ${gradient} bg-clip-text text-transparent`}>
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
        <input
          type="text"
          placeholder="Rechercher par titre, auteur, catégorie ou tag..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
          className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
              <tr>
                {columns.map(({ key, label }) => (
                  <th key={key} className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort(key)}
                      className="flex items-center gap-1 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                    >
                      {label} <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                ))}
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Tags</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Articles similaires</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {displayRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Copy className="h-16 w-16 text-gray-300 dark:text-gray-600 mb-3" />
                      <p className="text-gray-500 dark:text-gray-400 font-medium">Aucun article doublon trouvé</p>
                    </div>
                  </td>
                </tr>
              ) : (
                displayRows.map((article, index) => {
                  if (!article) return renderEmptyRow(index);

                  return (
                    <tr key={article.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                      {/* Title + rejection reason */}
                      <td className="px-4 py-3 max-w-xs">
                        <p className="font-medium text-gray-900 dark:text-white truncate">{article.title}</p>
                        <p
                          className="text-xs text-orange-600 dark:text-orange-400 mt-0.5 truncate max-w-[220px]"
                          title={article.rejectionReason}
                        >
                          {article.rejectionReason}
                        </p>
                      </td>

                      {/* Author */}
                      <td className="px-4 py-3">
                        {article.author ? (
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                              {profileImages[article.author.id] ? (
                                <img
                                  src={profileImages[article.author.id]}
                                  alt={article.author.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <img
                                  src="/images/user/profile.jpg"
                                  alt={article.author.name}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{article.author.name}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{article.author.email}</p>
                            </div>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">—</span>
                        )}
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3">
                        {article.category ? (
                          <span className="px-2.5 py-1 bg-purple-100 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 text-xs font-medium rounded-full">
                            {article.category.name}
                          </span>
                        ) : (
                          <span className="text-sm text-gray-400">—</span>
                        )}
                      </td>

                      {/* Duplicate Score */}
                      <td className="px-4 py-3">{scoreBar(article.duplicateScore)}</td>

                      {/* Date */}
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                        {formatDate(article.createdAt)}
                      </td>

                      {/* Tags */}
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {article.tags.length === 0 ? (
                            <span className="text-sm text-gray-400">—</span>
                          ) : (
                            article.tags.slice(0, 2).map((tag) => (
                              <span key={tag} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs rounded-full">
                                {tag}
                              </span>
                            ))
                          )}
                          {article.tags.length > 2 && (
                            <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-500 text-xs rounded-full">
                              +{article.tags.length - 2}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Similar articles */}
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setExpandedSimilarId(expandedSimilarId === article.id ? null : article.id)}
                          className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          <Link2 size={13} />
                          {article.similarArticlesCache.length} similaire{article.similarArticlesCache.length > 1 ? 's' : ''}
                        </button>

                        {expandedSimilarId === article.id && article.similarArticlesCache.length > 0 && (
                          <div className="mt-2 space-y-1.5 max-w-[220px]">
                            {article.similarArticlesCache.map((sim) => (
                              <div key={sim.id} className="text-xs bg-gray-50 dark:bg-gray-800 rounded-lg p-2 border border-gray-200 dark:border-gray-700">
                                <p className="font-medium text-gray-900 dark:text-white truncate" title={sim.title}>{sim.title}</p>
                                <div className="flex items-center justify-between mt-0.5">
                                  <span className="text-gray-500 dark:text-gray-400">{formatDate(sim.createdAt)}</span>
                                  <span className={`font-bold px-1.5 py-0.5 rounded ${scoreColor(sim.score)}`}>
                                    {Math.round(sim.score * 100)}%
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        <div className="relative" ref={openMenuId === article.id ? menuRef : undefined}>
                          <button
                            onClick={() => handleMenuOpen(article.id, index)}
                            disabled={loading[article.id]}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 transition-colors disabled:opacity-50"
                          >
                            {loading[article.id] ? <Loader2 size={18} className="animate-spin" /> : <MoreVertical size={18} />}
                          </button>

                          {openMenuId === article.id && !loading[article.id] && (
                            <div
                              className={`absolute z-[100] w-64 bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 py-2 ${
                                menuPosition === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'
                              }`}
                              style={{ left: '50%', transform: 'translateX(-90%)', right: 'auto' }}
                            >
                              <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800">
                                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{article.title}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                  Score doublon : <span className="font-bold text-orange-500">{Math.round(article.duplicateScore * 100)}%</span>
                                </p>
                              </div>

                              <button
                                onClick={() => handleViewArticle(article.id)}
                                className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-3 transition-colors"
                              >
                                <Eye size={16} className="text-gray-400" />
                                <span>Voir l'article</span>
                              </button>

                              <button
                                onClick={() => handleCopyRejectionReason(article.rejectionReason)}
                                className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-3 transition-colors"
                              >
                                <Copy size={16} className="text-gray-400" />
                                <span>Copier la raison de rejet</span>
                              </button>

                              <button
                                onClick={() => { router.push(`/profile/${article.author?.id}`); setOpenMenuId(null); }}
                                className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-3 transition-colors"
                              >
                                <User size={16} className="text-gray-400" />
                                <span>Voir l'auteur</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50">
            <span className="text-sm text-gray-700 dark:text-gray-300">
              {startIndex + 1} – {Math.min(startIndex + itemsPerPage, sortedArticles.length)} sur {sortedArticles.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        @keyframes slideIn { from { opacity: 0; transform: translateX(100px); } to { opacity: 1; transform: translateX(0); } }
        .animate-slideIn { animation: slideIn 0.3s ease-out; }
      `}</style>
    </div>
  );
}