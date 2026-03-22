import { useState, type FormEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import styles from './Login.module.css';
import clsx from 'clsx';

/**
 * Login component
 * 
 * Provides a login form with email and password fields.
 * Handles form submission, validation, and authentication errors.
 * Redirects to main app on successful authentication.
 * 
 * Requirements: 9.2, 9.3, 9.4, 9.5, 9.6
 */
export function Login(): React.ReactElement {
  const { login, completeNewPassword, isLoading, error, clearError, requiresNewPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Get the location they were trying to access, or default to home
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/';

  /**
   * Validate form inputs
   */
  const validateForm = (): boolean => {
    // Clear previous validation errors
    setValidationError(null);

    // Validate email
    if (!email.trim()) {
      setValidationError('Email is required');
      return false;
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setValidationError('Please enter a valid email address');
      return false;
    }

    // Validate password
    if (!password) {
      setValidationError('Password is required');
      return false;
    }

    if (password.length < 8) {
      setValidationError('Password must be at least 8 characters');
      return false;
    }

    return true;
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();

    // Clear any previous auth errors
    clearError();

    // Validate form
    if (!validateForm()) {
      return;
    }

    try {
      // Attempt login
      await login(email, password);
      
      // On success, redirect to the page they were trying to access
      navigate(from, { replace: true });
    } catch (err) {
      // Error is handled by the auth context and displayed via the error prop
      console.error('Login failed:', err);
    }
  };

  /**
   * Handle new password submission
   */
  const handleNewPasswordSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();

    // Clear any previous errors
    clearError();
    setValidationError(null);

    // Validate new password
    if (!newPassword) {
      setValidationError('New password is required');
      return;
    }

    if (newPassword.length < 8) {
      setValidationError('Password must be at least 8 characters');
      return;
    }

    // Check password requirements
    const hasLowercase = /[a-z]/.test(newPassword);
    const hasUppercase = /[A-Z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);

    if (!hasLowercase || !hasUppercase || !hasNumber || !hasSpecial) {
      setValidationError('Password must contain uppercase, lowercase, number, and special character');
      return;
    }

    // Validate password confirmation
    if (newPassword !== confirmPassword) {
      setValidationError('Passwords do not match');
      return;
    }

    try {
      await completeNewPassword(newPassword);
      
      // On success, redirect to the page they were trying to access
      navigate(from, { replace: true });
    } catch (err) {
      console.error('Password change failed:', err);
    }
  };

  /**
   * Handle input changes and clear errors
   */
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setEmail(e.target.value);
    setValidationError(null);
    clearError();
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setPassword(e.target.value);
    setValidationError(null);
    clearError();
  };

  const handleNewPasswordChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setNewPassword(e.target.value);
    setValidationError(null);
    clearError();
  };

  const handleConfirmPasswordChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setConfirmPassword(e.target.value);
    setValidationError(null);
    clearError();
  };

  // Display validation error or auth error
  const displayError = validationError || error;

  // Show new password form if required
  if (requiresNewPassword) {
    return (
      <div className={styles.container}>
        <div className={styles.card}>
          <div className={styles.header}>
            <h1 className={styles.title}>Set New Password</h1>
            <p className={styles.subtitle}>Please choose a new password for your account</p>
          </div>

          <form onSubmit={handleNewPasswordSubmit} className={styles.form}>
            {displayError && (
              <div className={styles.error} role="alert">
                {displayError}
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor="newPassword" className={styles.label}>
                New Password
              </label>
              <input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={handleNewPasswordChange}
                className={styles.input}
                placeholder="Enter new password"
                disabled={isLoading}
                autoComplete="new-password"
                autoFocus
              />
              <p className={styles.hint}>
                Must be at least 8 characters with uppercase, lowercase, number, and special character
              </p>
            </div>

            <div className={styles.field}>
              <label htmlFor="confirmPassword" className={styles.label}>
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={handleConfirmPasswordChange}
                className={styles.input}
                placeholder="Confirm new password"
                disabled={isLoading}
                autoComplete="new-password"
              />
            </div>

            <button
              type="submit"
              className={clsx(styles.button, isLoading && styles.buttonLoading)}
              disabled={isLoading}
            >
              {isLoading ? 'Setting password...' : 'Set Password'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>Alarm System</h1>
          <p className={styles.subtitle}>Sign in to your account</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {displayError && (
            <div className={styles.error} role="alert">
              {displayError}
            </div>
          )}

          <div className={styles.field}>
            <label htmlFor="email" className={styles.label}>
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={handleEmailChange}
              className={styles.input}
              placeholder="you@example.com"
              disabled={isLoading}
              autoComplete="email"
              autoFocus
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password" className={styles.label}>
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={handlePasswordChange}
              className={styles.input}
              placeholder="Enter your password"
              disabled={isLoading}
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className={clsx(styles.button, isLoading && styles.buttonLoading)}
            disabled={isLoading}
          >
            {isLoading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
