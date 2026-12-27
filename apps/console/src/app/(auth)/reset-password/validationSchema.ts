import { z } from 'zod';
import { passwordRegex } from '@/app/(auth)/accept-invite/validationSchema';
import { strings } from './strings';

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(1, strings.validation.passwordRequired)
      .regex(passwordRegex, strings.validation.passwordFormat),
    confirmPassword: z.string().min(1, strings.validation.confirmPasswordRequired),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: strings.validation.passwordsDoNotMatch,
    path: ['confirmPassword'],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
