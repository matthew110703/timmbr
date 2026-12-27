'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { Input, Button, Alert, Stack, Text } from '@timmbr/ui';
import { Mail } from 'lucide-react';
import { FadeView } from '@timmbr/motion';
import { authApi } from '@/app/(auth)/_lib';
import { zodResolver } from '@/app/(auth)/accept-invite/validationSchema';
import { ApiError } from '@/lib/api';
import { strings } from './strings';
import { forgotPasswordSchema, type ForgotPasswordFormValues } from './validationSchema';

export function ForgotPasswordForm() {
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setFormError(null);
    try {
      await authApi.forgotPassword(values.email);
      setIsSubmitted(true);
    } catch (err) {
      if (err instanceof ApiError || err instanceof Error) {
        setFormError(err.message);
      } else {
        setFormError(strings.errors.genericError);
      }
    }
  };

  if (isSubmitted) {
    return (
      <FadeView>
        <Stack gap={4}>
          <Alert variant="success" title={strings.success.title}>
            <Text variant="caption" className="mt-1">
              {strings.success.description}
            </Text>
          </Alert>
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link href="/login">{strings.buttons.backToLogin}</Link>
          </Button>
        </Stack>
      </FadeView>
    );
  }

  return (
    <FadeView>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
          {formError && (
            <Alert
              variant="destructive"
              title={formError}
              dismissible
              onClose={() => setFormError(null)}
            />
          )}

          <Input
            id="email"
            type="email"
            label={strings.form.emailLabel}
            placeholder={strings.form.emailPlaceholder}
            error={errors.email?.message}
            disabled={isSubmitting}
            autoComplete="email"
            {...register('email')}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full mt-2"
            loading={isSubmitting}
            loadingText={strings.form.submittingButton}
            leftIcon={<Mail className="w-4 h-4" />}
          >
            {strings.form.submitButton}
          </Button>

          <Button asChild variant="ghost" size="sm" className="w-full">
            <Link href="/login">{strings.buttons.backToLogin}</Link>
          </Button>
        </Stack>
      </form>
    </FadeView>
  );
}
