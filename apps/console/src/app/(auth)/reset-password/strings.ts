export const strings = {
  metadata: {
    title: 'Reset Password | Timmbr Console',
    description: 'Set a new password for your Timmbr Console account',
  },
  branding: {
    logoAlt: 'Timmbr Console Logo',
  },
  subtitle: 'Choose a strong new password for your administrative account.',
  validating: {
    loading: 'Verifying reset link...',
  },
  form: {
    passwordLabel: 'New Password',
    passwordPlaceholder: '••••••••',
    confirmPasswordLabel: 'Confirm New Password',
    confirmPasswordPlaceholder: '••••••••',
    submitButton: 'Reset Password',
    submittingButton: 'Resetting password...',
  },
  validation: {
    passwordRequired: 'Password is required',
    passwordFormat:
      'Password must be at least 8 characters long and contain at least one uppercase letter, one number, and one special character',
    confirmPasswordRequired: 'Please confirm your password',
    passwordsDoNotMatch: 'Passwords do not match',
  },
  errors: {
    missingToken: 'No reset token found in the link.',
    expiredTitle: 'Invalid or Expired Link',
    invalidOrExpiredToken:
      'This password reset link is invalid or has expired. Please request a new one.',
    genericError: 'Failed to reset password. Please try again.',
  },
  buttons: {
    backToLogin: 'Back to Login',
    requestNewLink: 'Request New Link',
  },
} as const;
