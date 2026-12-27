import { z } from 'zod';
import { strings } from './strings';

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, strings.validation.emailRequired)
    .email(strings.validation.emailInvalid),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
