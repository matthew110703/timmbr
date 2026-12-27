export const strings = {
  metadata: {
    title: 'Forgot Password | Timmbr Console',
    description: 'Request a password reset link for your Timmbr Console account',
  },
  branding: {
    logoAlt: 'Timmbr Console Logo',
  },
  title: 'Forgot Password',
  subtitle: 'Enter your administrative email address and we will send you a password reset link.',
  form: {
    emailLabel: 'Email address',
    emailPlaceholder: 'admin@timmbr.com',
    submitButton: 'Send Reset Link',
    submittingButton: 'Sending link...',
  },
  validation: {
    emailRequired: 'Email address is required',
    emailInvalid: 'Please enter a valid email address',
  },
  success: {
    title: 'Check your email',
    description:
      'If an account exists for that email address, a password reset link has been sent.',
  },
  buttons: {
    backToLogin: 'Back to Login',
  },
  errors: {
    genericError: 'Unable to process request. Please try again.',
  },
} as const;
