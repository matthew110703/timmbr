'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Button,
  Badge,
  Avatar,
  Card,
  Stack,
  Inline,
  Text,
  Input,
  Alert,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  DataList,
  DataListItem,
  DataListLabel,
  DataListValue,
  toast,
} from '@timmbr/ui';
import { LogOut, KeyRound, Save } from 'lucide-react';
import type { UserProfile } from '@/types/auth';
import { strings } from '@/app/(console)/strings';
import { PERMISSION_GROUPS } from '@/app/(console)/users/types';
import { authApi } from '@/app/(auth)/_lib/auth';
import { passwordRegex } from '@/app/(auth)/accept-invite/validationSchema';
import { ApiError } from '@/lib/api';
import { UserRoleBadge } from '@/app/(console)/users/_components/UserRoleBadge';

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile?: UserProfile | null;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? '—'
      : new Intl.DateTimeFormat('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(d);
  } catch {
    return '—';
  }
}

export function ProfileDialog({ open, onOpenChange, profile }: ProfileDialogProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState('details');

  // Edit display name state
  const [nameInput, setNameInput] = React.useState(profile?.name ?? '');
  const [nameError, setNameError] = React.useState<string | null>(null);
  const [isSavingName, setIsSavingName] = React.useState(false);

  // Change password state
  const [oldPassword, setOldPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [pwError, setPwError] = React.useState<string | null>(null);
  const [isChangingPw, setIsChangingPw] = React.useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = React.useState(false);

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        setNameInput(profile?.name ?? '');
        setNameError(null);
        setPwError(null);
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setActiveTab('details');
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange, profile?.name],
  );

  React.useEffect(() => {
    if (!open && typeof document !== 'undefined') {
      const clearPointerEvents = () => {
        if (document.body.style.pointerEvents === 'none') {
          document.body.style.removeProperty('pointer-events');
        }
      };
      clearPointerEvents();
      const timerId = window.setTimeout(clearPointerEvents, 250);
      return () => window.clearTimeout(timerId);
    }
  }, [open]);

  const initials = React.useMemo(() => {
    if (!profile?.name) return undefined;
    const words = profile.name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return undefined;
    if (words.length === 1) return words[0].charAt(0).toUpperCase();
    return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
  }, [profile]);

  const isMaster = profile?.role === 'MASTER';

  const grantedPermissions = React.useMemo(
    () => profile?.permissions ?? [],
    [profile?.permissions],
  );

  const grantedGroups = React.useMemo(() => {
    if (isMaster) return [];
    return PERMISSION_GROUPS.map((group) => ({
      ...group,
      granted: group.permissions.filter((perm) => grantedPermissions.includes(perm.id)),
    })).filter((group) => group.granted.length > 0);
  }, [isMaster, grantedPermissions]);

  const fields = React.useMemo(
    () => [
      {
        label: strings.profile.dialog.fields.id,
        value: (
          <Text variant="caption" foreground="muted" className="font-mono select-all break-all">
            {profile?.id || '—'}
          </Text>
        ),
      },
      {
        label: strings.profile.dialog.fields.phone,
        value: (
          <Text variant="body-2" weight="medium" className="truncate">
            {profile?.phone || '—'}
          </Text>
        ),
      },
      {
        label: strings.profile.dialog.fields.lastLogin,
        value: (
          <Text variant="body-2" weight="medium">
            {formatDate(profile?.lastLoginAt)}
          </Text>
        ),
      },
      {
        label: strings.profile.dialog.fields.createdAt,
        value: (
          <Text variant="body-2" weight="medium">
            {formatDate(profile?.createdAt)}
          </Text>
        ),
      },
      {
        label: strings.profile.dialog.fields.updatedAt,
        value: (
          <Text variant="body-2" weight="medium">
            {formatDate(profile?.updatedAt)}
          </Text>
        ),
      },
    ],
    [profile],
  );

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (trimmed.length < 3) {
      setNameError(strings.profile.dialog.editProfile.nameMinLength);
      return;
    }
    if (trimmed.length > 64) {
      setNameError(strings.profile.dialog.editProfile.nameMaxLength);
      return;
    }
    setNameError(null);
    setIsSavingName(true);
    try {
      await authApi.updateProfile({ name: trimmed });
      toast.success(strings.profile.dialog.editProfile.success);
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : strings.profile.dialog.editProfile.error;
      setNameError(msg);
      toast.error(strings.profile.dialog.editProfile.error, msg);
    } finally {
      setIsSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);

    if (!oldPassword || !newPassword || !confirmPassword) {
      setPwError(strings.profile.dialog.changePassword.required);
      return;
    }
    if (!passwordRegex.test(newPassword)) {
      setPwError(strings.profile.dialog.changePassword.invalidFormat);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError(strings.profile.dialog.changePassword.mismatch);
      return;
    }

    setIsChangingPw(true);
    try {
      await authApi.changePassword(oldPassword, newPassword);
      toast.success(strings.profile.dialog.changePassword.success);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : strings.profile.dialog.changePassword.error;
      setPwError(msg);
    } finally {
      setIsChangingPw(false);
    }
  };

  const handleLogoutAll = async () => {
    setIsLoggingOutAll(true);
    try {
      await authApi.logoutAll();
      onOpenChange(false);
      router.replace('/login');
    } catch (err) {
      setIsLoggingOutAll(false);
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : strings.profile.dialog.sessions.error;
      toast.error(strings.profile.dialog.sessions.error, msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="sm:max-w-xl max-h-[90vh] flex flex-col p-0 overflow-hidden"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (typeof document !== 'undefined' && document.body.style.pointerEvents === 'none') {
            document.body.style.removeProperty('pointer-events');
          }
        }}
      >
        <DialogHeader className="p-6 pb-4 shrink-0 border-b border-border/40">
          <DialogTitle>{strings.profile.dialog.title}</DialogTitle>
          <DialogDescription>{strings.profile.dialog.description}</DialogDescription>
        </DialogHeader>

        <DialogBody className="flex-1 min-h-0 overflow-y-auto p-6 space-y-4">
          {/* Identity Header Card */}
          <Card
            variant="subtle"
            padding="none"
            className="p-4 border border-border/50 bg-muted/20 rounded-xl"
          >
            <Inline gap={4} align="center" justify="between" wrap={false}>
              <Inline gap={3} align="center" wrap={false} className="min-w-0 flex-1">
                <Avatar
                  size="lg"
                  initials={initials}
                  alt={profile?.name || 'User Avatar'}
                  className="ring-2 ring-primary/20 shrink-0"
                />
                <Stack gap={1} className="min-w-0 flex-1">
                  <Inline gap={2} align="center" wrap>
                    <Text variant="body-1" weight="semibold" className="truncate">
                      {profile?.name || '—'}
                    </Text>
                    {profile?.role && <UserRoleBadge role={profile.role} />}
                  </Inline>
                  <Text variant="caption" foreground="muted" className="truncate">
                    {profile?.email || '—'}
                  </Text>
                </Stack>
              </Inline>

              {profile?.emailVerified !== undefined && (
                <Badge
                  variant={profile.emailVerified ? 'success' : 'subtle'}
                  size="sm"
                  dot
                  className="shrink-0"
                >
                  {profile.emailVerified
                    ? strings.profile.dialog.fields.verified
                    : strings.profile.dialog.fields.unverified}
                </Badge>
              )}
            </Inline>
          </Card>

          <Tabs value={activeTab} onValueChange={setActiveTab} size="sm">
            <TabsList className="mb-4">
              <TabsTrigger value="details">{strings.profile.dialog.tabs.details}</TabsTrigger>
              <TabsTrigger value="security">{strings.profile.dialog.tabs.security}</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="space-y-4">
              {/* Edit Profile Form */}
              <Card
                variant="outline"
                padding="none"
                className="p-4 border border-border bg-card rounded-xl shadow-xs"
              >
                <form onSubmit={handleSaveName}>
                  <Stack gap={3}>
                    <Text variant="body-2" weight="semibold" className="text-foreground">
                      {strings.profile.dialog.editProfile.title}
                    </Text>
                    <Inline gap={2} align="end" wrap>
                      <div className="flex-1 min-w-[200px]">
                        <Input
                          id="profile-name"
                          label={strings.profile.dialog.editProfile.nameLabel}
                          placeholder={strings.profile.dialog.editProfile.namePlaceholder}
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          error={nameError ?? undefined}
                          disabled={isSavingName}
                        />
                      </div>
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        loading={isSavingName}
                        loadingText={strings.profile.dialog.editProfile.saving}
                        disabled={isSavingName || nameInput.trim() === (profile?.name ?? '').trim()}
                        leftIcon={<Save className="size-3.5" />}
                      >
                        {strings.profile.dialog.editProfile.save}
                      </Button>
                    </Inline>
                  </Stack>
                </form>
              </Card>

              {/* Account Details Card */}
              <Card
                variant="outline"
                padding="none"
                className="p-4 border border-border bg-card rounded-xl shadow-xs"
              >
                <Stack gap={3}>
                  <Text variant="body-2" weight="semibold" className="text-foreground">
                    {strings.profile.dialog.detailsSection}
                  </Text>
                  <DataList divided size="sm">
                    {fields.map(({ label, value }) => (
                      <DataListItem key={label} align="center">
                        <DataListLabel minWidth={115}>
                          <Text variant="caption" foreground="muted" weight="medium">
                            {label}
                          </Text>
                        </DataListLabel>
                        <DataListValue>{value}</DataListValue>
                      </DataListItem>
                    ))}
                  </DataList>
                </Stack>
              </Card>

              {/* Assigned Permissions Card */}
              <Card
                variant="outline"
                padding="none"
                className="p-4 border border-border bg-card rounded-xl shadow-xs"
              >
                <Stack gap={3}>
                  <Inline justify="between" align="center" wrap gap={2}>
                    <Text variant="body-2" weight="semibold" className="text-foreground">
                      {strings.profile.dialog.permissionsSection}
                    </Text>
                    {isMaster ? (
                      <Badge variant="warning" size="sm" dot>
                        {strings.profile.dialog.masterAccessBadge}
                      </Badge>
                    ) : (
                      <Badge variant="subtle" size="sm">
                        {grantedPermissions.length}{' '}
                        {strings.profile.dialog.permissionsGrantedSuffix}
                      </Badge>
                    )}
                  </Inline>

                  {isMaster ? (
                    <Text variant="caption" foreground="muted">
                      {strings.profile.dialog.masterAccessDescription}
                    </Text>
                  ) : grantedGroups.length === 0 ? (
                    <Text variant="caption" foreground="muted">
                      {strings.profile.dialog.noPermissionsAssigned}
                    </Text>
                  ) : (
                    <Stack gap={3} className="divide-y divide-border/50">
                      {grantedGroups.map((group, index) => (
                        <Stack key={group.id} gap={1.5} className={index > 0 ? 'pt-3' : undefined}>
                          <Text variant="caption" weight="semibold" foreground="muted">
                            {group.label}
                          </Text>
                          <Inline gap={1.5} wrap>
                            {group.granted.map((perm) => (
                              <Badge key={perm.id} variant="subtle" size="sm">
                                {perm.label}
                              </Badge>
                            ))}
                          </Inline>
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </Stack>
              </Card>
            </TabsContent>

            <TabsContent value="security" className="space-y-4">
              {/* Change Password Card */}
              <Card
                variant="outline"
                padding="none"
                className="p-4 border border-border bg-card rounded-xl shadow-xs"
              >
                <form onSubmit={handleChangePassword}>
                  <Stack gap={3}>
                    <Stack gap={1}>
                      <Text variant="body-2" weight="semibold" className="text-foreground">
                        {strings.profile.dialog.changePassword.title}
                      </Text>
                      <Text variant="caption" foreground="muted">
                        {strings.profile.dialog.changePassword.description}
                      </Text>
                    </Stack>

                    {pwError && (
                      <Alert
                        variant="destructive"
                        title={pwError}
                        dismissible
                        onClose={() => setPwError(null)}
                      />
                    )}

                    <Input
                      id="old-password"
                      type="password"
                      label={strings.profile.dialog.changePassword.currentLabel}
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      disabled={isChangingPw}
                      autoComplete="current-password"
                      showPasswordToggle
                    />

                    <Input
                      id="new-password"
                      type="password"
                      label={strings.profile.dialog.changePassword.newLabel}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={isChangingPw}
                      autoComplete="new-password"
                      showPasswordToggle
                    />

                    <Input
                      id="confirm-new-password"
                      type="password"
                      label={strings.profile.dialog.changePassword.confirmLabel}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={isChangingPw}
                      autoComplete="new-password"
                      showPasswordToggle
                    />

                    <div>
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        loading={isChangingPw}
                        loadingText={strings.profile.dialog.changePassword.submitting}
                        leftIcon={<KeyRound className="size-3.5" />}
                      >
                        {strings.profile.dialog.changePassword.submit}
                      </Button>
                    </div>
                  </Stack>
                </form>
              </Card>

              {/* Sign out all devices */}
              <Card
                variant="outline"
                padding="none"
                className="p-4 border border-destructive/30 bg-card rounded-xl shadow-xs"
              >
                <Stack gap={3}>
                  <Stack gap={1}>
                    <Text variant="body-2" weight="semibold" className="text-foreground">
                      {strings.profile.dialog.sessions.title}
                    </Text>
                    <Text variant="caption" foreground="muted">
                      {strings.profile.dialog.sessions.description}
                    </Text>
                  </Stack>
                  <div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      loading={isLoggingOutAll}
                      loadingText={strings.profile.dialog.sessions.loggingOutAll}
                      leftIcon={<LogOut className="size-3.5" />}
                      onClick={handleLogoutAll}
                    >
                      {strings.profile.dialog.sessions.logoutAll}
                    </Button>
                  </div>
                </Stack>
              </Card>
            </TabsContent>
          </Tabs>
        </DialogBody>

        <DialogFooter className="p-4 px-6 border-t border-border/40 bg-muted/20 shrink-0">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {strings.profile.dialog.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
