// components/tags/TagsSelector.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Plus, X, Check, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Tag {
  id: number;
  name: string;
}

interface TagsSelectorProps {
  availableTags: Tag[];
  selectedTags: number[];
  toggleTag: (tagId: number) => void;
  isSubmitting: boolean;
  onCreateTag?: (tagName: string) => Promise<Tag | void>;
}

// Fonction pour formater le nom du tag
const formatTagName = (input: string): string => {
  // Supprimer tous les # au début
  let name = input.replace(/^#+/, '');
  
  // Supprimer les espaces au début et à la fin
  name = name.trim();
  
  if (name.length === 0) return '';
  
  // Mettre la première lettre en majuscule, le reste en minuscule
  name = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
  
  // Ajouter un # au début
  return `#${name}`;
};

export default function TagsSelector({
  availableTags,
  selectedTags,
  toggleTag,
  isSubmitting,
  onCreateTag
}: TagsSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [formattedQuery, setFormattedQuery] = useState('');
  const [filteredTags, setFilteredTags] = useState<Tag[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Mettre à jour le formattedQuery quand searchQuery change
  useEffect(() => {
    if (searchQuery.trim()) {
      setFormattedQuery(formatTagName(searchQuery));
    } else {
      setFormattedQuery('');
    }
  }, [searchQuery]);

  // Filtrer les tags en fonction de la recherche
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredTags([]);
      setShowDropdown(false);
      return;
    }

    const query = searchQuery.toLowerCase();
    // Rechercher sans tenir compte du # et de la casse
    const filtered = availableTags
      .filter(tag => {
        const tagNameWithoutHash = tag.name.replace(/^#/, '').toLowerCase();
        const searchWithoutHash = query.replace(/^#/, '').toLowerCase();
        return tagNameWithoutHash.includes(searchWithoutHash);
      })
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 10);

    setFilteredTags(filtered);
    setShowDropdown(filtered.length > 0);
    setErrorMessage(null);
  }, [searchQuery, availableTags]);

  // Fermer le dropdown quand on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node) &&
          inputRef.current && !inputRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSelectTag = (tag: Tag) => {
    toggleTag(tag.id);
    setSearchQuery('');
    setShowDropdown(false);
    setSuccessMessage(`Tag ${tag.name} sélectionné`);
    setTimeout(() => setSuccessMessage(null), 2000);
  };

  const handleCreateTag = async () => {
    if (!searchQuery.trim() || !onCreateTag) return;

    const formattedName = formatTagName(searchQuery);
    
    // Vérifier si le tag existe déjà (avec ou sans #)
    const existingTag = availableTags.find(
      tag => tag.name.toLowerCase() === formattedName.toLowerCase()
    );

    if (existingTag) {
      setErrorMessage(`Le tag ${formattedName} existe déjà !`);
      return;
    }

    setIsCreating(true);
    try {
      const newTag = await onCreateTag(formattedName);
      
      if (newTag && 'id' in newTag) {
        toggleTag((newTag as Tag).id);
        setSuccessMessage(`Tag ${formattedName} créé et sélectionné !`);
      } else {
        setSuccessMessage(`Tag ${formattedName} créé !`);
      }
      
      setSearchQuery('');
      setShowDropdown(false);
    } catch (error) {
      setErrorMessage("Erreur lors de la création du tag");
    } finally {
      setIsCreating(false);
      setTimeout(() => setSuccessMessage(null), 2000);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      
      if (filteredTags.length > 0) {
        // Si des tags correspondent, sélectionner le premier
        handleSelectTag(filteredTags[0]);
      } else if (searchQuery.trim() && onCreateTag) {
        // Sinon, proposer la création
        handleCreateTag();
      }
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  const selectedTagsData = selectedTags
    .map(id => availableTags.find(t => t.id === id))
    .filter((tag): tag is Tag => tag !== undefined);

  return (
    <div className="mb-6">
      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        Tags <span className="text-red-500">*</span>
      </label>

      {/* Aperçu du formatage */}
      {searchQuery.trim() && (
        <div className="mb-2 text-xs text-gray-500 dark:text-gray-400">
          Aperçu : <span className="font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
            {formattedQuery || 'Format invalide'}
          </span>
        </div>
      )}

      {/* Zone de recherche et d'ajout */}
      <div className="relative mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            onFocus={() => searchQuery.trim() && setShowDropdown(true)}
            onKeyDown={handleKeyDown}
            placeholder="Rechercher ou ajouter un tag (ex: java → #Java)"
            disabled={isSubmitting || isCreating}
            className="w-full pl-9 pr-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 bg-white dark:bg-gray-800 disabled:opacity-50"
          />
          {searchQuery.trim() && onCreateTag && (
            <button
              onClick={handleCreateTag}
              disabled={isCreating || isSubmitting}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title={`Créer le tag ${formattedQuery}`}
            >
              <Plus size={16} />
            </button>
          )}
        </div>

        {/* Dropdown des résultats de recherche */}
        <AnimatePresence>
          {showDropdown && (
            <motion.div
              ref={dropdownRef}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-y-auto"
            >
              {filteredTags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => handleSelectTag(tag)}
                  className={`w-full flex items-center justify-between px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                    selectedTags.includes(tag.id) ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                  }`}
                >
                  <span className="text-gray-900 dark:text-white font-mono">{tag.name}</span>
                  {selectedTags.includes(tag.id) && (
                    <Check size={16} className="text-blue-600 dark:text-blue-400" />
                  )}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Messages de statut */}
        <AnimatePresence>
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute mt-1 w-full bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-2 text-sm text-red-600 dark:text-red-400 flex items-center gap-2"
            >
              <AlertCircle size={14} />
              {errorMessage}
            </motion.div>
          )}
          
          {successMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute mt-1 w-full bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-2 text-sm text-green-600 dark:text-green-400 flex items-center gap-2"
            >
              <Check size={14} />
              {successMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tags disponibles en grille */}
      <div className="mb-4">
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
          Tags disponibles :
        </p>
        <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800/50">
          {availableTags.length > 0 ? (
            availableTags.map((tag) => (
              <button
                key={tag.id}
                onClick={() => toggleTag(tag.id)}
                disabled={isSubmitting}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all disabled:opacity-50 font-mono ${
                  selectedTags.includes(tag.id)
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                }`}
              >
                {tag.name}
              </button>
            ))
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400 py-2">
              Aucun tag disponible
            </p>
          )}
        </div>
      </div>

      {/* Tags sélectionnés */}
      {selectedTagsData.length > 0 && (
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
            Tags sélectionnés ({selectedTagsData.length}) :
          </p>
          <div className="flex flex-wrap gap-2">
            {selectedTagsData.map((tag) => (
              <span 
                key={tag.id} 
                className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-full text-sm font-mono"
              >
                {tag.name}
                <button 
                  onClick={() => toggleTag(tag.id)}
                  disabled={isSubmitting}
                  className="hover:text-blue-900 dark:hover:text-blue-100 disabled:opacity-50"
                >
                  <X size={14} />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}