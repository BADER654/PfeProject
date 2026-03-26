'use client';

import { useState, useEffect } from 'react';
import { Key, Shield, Monitor, Eye, EyeOff, CheckCircle2, AlertCircle, Lock } from 'lucide-react';
import ToggleOption from './ToggleOption';
import { useTranslation } from '@/context/LanguageContext';

interface SecurityTabProps {
  security: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    twoFactorEnabled: boolean;
  };
  onPasswordChange: (data: { currentPassword: string; newPassword: string; confirmPassword: string }) => void;
  onTwoFactorToggle: () => void;
  userId: string;
}

export default function SecurityTab({ security, onPasswordChange, onTwoFactorToggle, userId }: SecurityTabProps) {
  const { t } = useTranslation();
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const [localSecurity, setLocalSecurity] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Validation du mot de passe
  const [passwordStrength, setPasswordStrength] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false,
  });

  // Réinitialiser quand security change
  useEffect(() => {
    setLocalSecurity({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
    setError('');
    setSuccess(false);
  }, [security]);

  // Vérifier la force du mot de passe
  useEffect(() => {
    setPasswordStrength({
      length: localSecurity.newPassword.length >= 8,
      uppercase: /[A-Z]/.test(localSecurity.newPassword),
      lowercase: /[a-z]/.test(localSecurity.newPassword),
      number: /[0-9]/.test(localSecurity.newPassword),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(localSecurity.newPassword),
    });
  }, [localSecurity.newPassword]);

  const isPasswordValid = Object.values(passwordStrength).every(Boolean);

  const handleChange = (field: string, value: string) => {
    setLocalSecurity(prev => ({ ...prev, [field]: value }));
    setError('');
    setSuccess(false);
  };

  const handleSubmit = async () => {
    setError('');

    // Validations
    if (!localSecurity.currentPassword) {
      setError(t('security.current_password_required'));
      return;
    }

    if (!localSecurity.newPassword) {
      setError(t('security.new_password_required'));
      return;
    }

    if (!isPasswordValid) {
      setError(t('security.password_criteria_not_met'));
      return;
    }

    if (localSecurity.newPassword !== localSecurity.confirmPassword) {
      setError(t('security.passwords_do_not_match'));
      return;
    }

    if (localSecurity.currentPassword === localSecurity.newPassword) {
      setError(t('security.password_same_as_old'));
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem('auth_token');
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
      
      const response = await fetch(`${API_URL}/api/users/${userId}/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword: localSecurity.currentPassword,
          newPassword: localSecurity.newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || t('security.password_change_error'));
      }

      setSuccess(true);
      
      onPasswordChange({
        currentPassword: localSecurity.currentPassword,
        newPassword: localSecurity.newPassword,
        confirmPassword: localSecurity.confirmPassword,
      });

      setLocalSecurity({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      setTimeout(() => {
        setSuccess(false);
      }, 3000);

    } catch (error: any) {
      console.error('Error changing password:', error);
      setError(error.message || t('security.password_change_error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Mot de passe */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
        <div className="flex items-center gap-2 mb-2">
          <Key className="h-5 w-5 text-gray-700 dark:text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {t('security.password_title')}
          </h3>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          {t('security.password_description')}
        </p>

        {/* Success Message */}
        {success && (
          <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-green-900 dark:text-green-100">
                {t('security.password_changed_success')}
              </h3>
              <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                {t('security.password_updated_message')}
              </p>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-red-900 dark:text-red-100">
                {t('common.error')}
              </h3>
              <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                {error}
              </p>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {/* Mot de passe actuel */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {t('security.current_password')} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type={showCurrentPassword ? 'text' : 'password'}
                value={localSecurity.currentPassword}
                onChange={(e) => handleChange('currentPassword', e.target.value)}
                disabled={isSubmitting}
                className="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white disabled:opacity-50"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showCurrentPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* Nouveau mot de passe */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {t('security.new_password')} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type={showNewPassword ? 'text' : 'password'}
                value={localSecurity.newPassword}
                onChange={(e) => handleChange('newPassword', e.target.value)}
                disabled={isSubmitting}
                className="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white disabled:opacity-50"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            {/* Password Strength Indicators */}
            {localSecurity.newPassword && (
              <div className="mt-3 space-y-2">
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {t('security.password_criteria')}
                </p>
                <div className="space-y-1">
                  <div className={`flex items-center gap-2 text-xs ${passwordStrength.length ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${passwordStrength.length ? 'bg-green-600' : 'bg-gray-300'}`} />
                    {t('security.criteria_min_length')}
                  </div>
                  <div className={`flex items-center gap-2 text-xs ${passwordStrength.uppercase ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${passwordStrength.uppercase ? 'bg-green-600' : 'bg-gray-300'}`} />
                    {t('security.criteria_uppercase')}
                  </div>
                  <div className={`flex items-center gap-2 text-xs ${passwordStrength.lowercase ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${passwordStrength.lowercase ? 'bg-green-600' : 'bg-gray-300'}`} />
                    {t('security.criteria_lowercase')}
                  </div>
                  <div className={`flex items-center gap-2 text-xs ${passwordStrength.number ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${passwordStrength.number ? 'bg-green-600' : 'bg-gray-300'}`} />
                    {t('security.criteria_number')}
                  </div>
                  <div className={`flex items-center gap-2 text-xs ${passwordStrength.special ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${passwordStrength.special ? 'bg-green-600' : 'bg-gray-300'}`} />
                    {t('security.criteria_special')}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Confirmer mot de passe */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {t('security.confirm_password')} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={localSecurity.confirmPassword}
                onChange={(e) => handleChange('confirmPassword', e.target.value)}
                disabled={isSubmitting}
                className="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white disabled:opacity-50"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {localSecurity.confirmPassword && localSecurity.newPassword !== localSecurity.confirmPassword && (
              <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                {t('security.passwords_do_not_match')}
              </p>
            )}
          </div>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !isPasswordValid || localSecurity.newPassword !== localSecurity.confirmPassword}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSubmitting && (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            )}
            {isSubmitting ? t('security.changing') : t('security.update_password')}
          </button>
        </div>
      </div>

      {/* Authentification à deux facteurs */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
        <div className="flex items-center gap-2 mb-2">
          <Shield className="h-5 w-5 text-gray-700 dark:text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {t('security.two_factor_title')}
          </h3>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          {t('security.two_factor_description')}
        </p>

        <ToggleOption
          label={t('security.two_factor_enabled')}
          description={t('security.two_factor_enabled_desc')}
          checked={security.twoFactorEnabled}
          onChange={onTwoFactorToggle}
        />
      </div>

      {/* Sessions actives */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          {t('security.active_sessions')}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          {t('security.active_sessions_description')}
        </p>

        <div className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-800 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <Monitor className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="font-medium text-gray-900 dark:text-white">MacBook Pro - Chrome</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Paris, France · {t('security.active_now')}
              </p>
            </div>
          </div>
          <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-medium rounded-full">
            {t('security.current_session')}
          </span>
        </div>

        <button className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium">
          {t('security.logout_other_sessions')}
        </button>
      </div>
    </>
  );
}