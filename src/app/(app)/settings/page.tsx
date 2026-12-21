"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import ChangePasswordForm from "@/components/forms/ChangePasswordForm/ChangePasswordForm";
import SettingsForm from "@/components/forms/SettingsForm/SettingsForm";
import SettingsSkeleton from "@/components/settings/SettingsSkeleton/SettingsSkeleton";
import ErrorState from "@/components/ui/ErrorState/ErrorState";
import Toast from "@/components/ui/Toast/Toast";

import { QUERY_KEYS } from "@/constants/queryKeys";
import { useCurrentUser } from "@/contexts/CurrentUserContext";
import { useToast } from "@/hooks/useToast";
import { getSettings, updateSettings } from "@/services/settingsService";
import { Settings } from "@/types/settings";

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { user, isAdmin } = useCurrentUser();

  const isProtectedDemoAccount = [
    "admin@email.com",
    "manager@email.com",
    "user@email.com",
  ].includes(user.email);

  const { toastMessage, toastType, showToast } = useToast();

  const {
    data: settings,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.settings,
    queryFn: ({ signal }) => getSettings(signal),
  });

  const updateSettingsMutation = useMutation({
    mutationFn: updateSettings,
    onSuccess: async (savedSettings) => {
      await queryClient.cancelQueries({
        queryKey: QUERY_KEYS.settings,
      });

      queryClient.setQueryData(QUERY_KEYS.settings, savedSettings);

      await queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.users,
      });
    },
  });

  async function handleSave(newSettings: Settings): Promise<string | null> {
    try {
      await updateSettingsMutation.mutateAsync({
        name: newSettings.name,
        email: newSettings.email,

        ...(isAdmin && {
          workspaceName: newSettings.workspaceName,
        }),
      });

      showToast("Settings saved successfully.");

      router.refresh();

      return null;
    } catch (error) {
      return error instanceof Error ? error.message : "Unable to save settings.";
    }
  }

  return (
    <div>
      <h1 className="page-title">Settings</h1>

      <p className="page-description">Manage your account and workspace preferences.</p>

      <div className="mt-7">
        {isPending && <SettingsSkeleton />}

        {!settings && error && <ErrorState message={error.message} onRetry={() => refetch()} />}

        {settings && (
          <div className="space-y-5">
            <SettingsForm
              initialValues={settings}
              canManageWorkspace={isAdmin}
              isProfileLocked={isProtectedDemoAccount}
              onSave={handleSave}
            />

            <ChangePasswordForm onSuccess={showToast} isDisabled={isProtectedDemoAccount} />
          </div>
        )}
      </div>

      {toastMessage && <Toast message={toastMessage} type={toastType} />}
    </div>
  );
}
