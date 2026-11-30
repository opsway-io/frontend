import {
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  FormLabel,
  Input,
  Modal,
  ModalClose,
  ModalDialog,
  Stack,
  Typography,
} from "@mui/joy";
import { enqueueSnackbar } from "notistack";
import { FunctionComponent, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { deleteUser, updatePassword } from "../../../../api/endpoints/users";
import PasswordStrength from "../../../../components/PasswordStrength/PasswordStrength";
import SettingsCard from "../../../../components/SettingsCard/SettingsCard";
import useAuthenticationStore from "../../../../hooks/authentication.store";
import { useCurrentUser } from "../../../../hooks/user.query";

const MIN_PASSWORD_LENGTH = 8;

interface PasswordFormValues {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const SecurityTab: FunctionComponent = () => {
  const { data: user } = useCurrentUser();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { isValid, isSubmitting, errors },
  } = useForm<PasswordFormValues>({
    mode: "onChange",
    defaultValues: { oldPassword: "", newPassword: "", confirmPassword: "" },
  });

  const newPassword = useWatch({ control, name: "newPassword" });

  const onSubmit = handleSubmit(async (values) => {
    if (!user) return;

    try {
      await updatePassword(user.id, values.oldPassword, values.newPassword);
      enqueueSnackbar("Password updated", { variant: "success" });
      reset();
    } catch {
      enqueueSnackbar("Failed to update password", { variant: "error" });
    }
  });

  const handleDeleteAccount = async () => {
    if (!user || confirmEmail.trim() !== user.email) return;
    setIsDeleting(true);
    try {
      await deleteUser(user.id);
      enqueueSnackbar("Account deleted", { variant: "success" });
      useAuthenticationStore.getState().logOut();
    } catch {
      enqueueSnackbar(
        "Failed to delete account. Transfer or delete owned teams first.",
        { variant: "error" },
      );
      setIsDeleting(false);
    }
  };

  return (
    <Stack spacing={2}>
      <form onSubmit={onSubmit}>
        <SettingsCard
          title="Change password"
          description={`Set a new password for your account. The new password must be at least ${MIN_PASSWORD_LENGTH} characters long.`}
          actions={
            <Button
              type="submit"
              disabled={!isValid || !user}
              loading={isSubmitting}
            >
              Change password
            </Button>
          }
        >
          {user?.hasPassword && (
            <FormControl required>
              <FormLabel>Current password</FormLabel>
              <Input
                type="password"
                autoComplete="current-password"
                slotProps={{
                  input: register("oldPassword", { required: true }),
                }}
              />
            </FormControl>
          )}

          <FormControl required error={!!errors.newPassword}>
            <FormLabel>New password</FormLabel>
            <Input
              type="password"
              autoComplete="new-password"
              slotProps={{
                input: register("newPassword", {
                  required: true,
                  minLength: MIN_PASSWORD_LENGTH,
                  // Re-check the confirmation when the new password changes.
                  deps: ["confirmPassword"],
                }),
              }}
            />
            <Stack sx={{ mt: 1 }}>
              <PasswordStrength value={newPassword} />
            </Stack>
            {errors.newPassword?.type === "minLength" && (
              <FormHelperText>
                Password must be at least {MIN_PASSWORD_LENGTH} characters long.
              </FormHelperText>
            )}
          </FormControl>

          <FormControl required error={!!errors.confirmPassword}>
            <FormLabel>Repeat new password</FormLabel>
            <Input
              type="password"
              autoComplete="new-password"
              slotProps={{
                input: register("confirmPassword", {
                  required: true,
                  validate: (value, values) => value === values.newPassword,
                }),
              }}
            />
            {errors.confirmPassword?.type === "validate" && (
              <FormHelperText>Passwords do not match.</FormHelperText>
            )}
          </FormControl>
        </SettingsCard>
      </form>

      <SettingsCard
        danger
        title="Delete account"
        description="Permanently delete your personal Opsway user account, notification preferences, and active sessions. If you are the sole owner of a workspace, transfer ownership or delete the workspace first."
        actions={
          <Button
            color="danger"
            disabled={!user}
            onClick={() => {
              setConfirmEmail("");
              setDeleteDialogOpen(true);
            }}
          >
            Delete account
          </Button>
        }
      />

      {user && deleteDialogOpen && (
        <Modal open onClose={() => setDeleteDialogOpen(false)}>
          <ModalDialog sx={{ width: 480, maxWidth: "calc(100vw - 32px)" }}>
            <ModalClose />
            <DialogTitle>Delete your Opsway account?</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 0.5 }}>
                <Typography level="body-sm" textColor="text.secondary">
                  This action is permanent and cannot be undone. Type{" "}
                  <strong>{user.email}</strong> below to confirm account
                  deletion.
                </Typography>
                <FormControl>
                  <FormLabel>Confirm email address</FormLabel>
                  <Input
                    value={confirmEmail}
                    onChange={(e) => setConfirmEmail(e.target.value)}
                    placeholder={user.email}
                  />
                </FormControl>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button
                color="danger"
                loading={isDeleting}
                disabled={confirmEmail.trim() !== user.email}
                onClick={handleDeleteAccount}
              >
                Permanently delete account
              </Button>
              <Button
                variant="plain"
                color="neutral"
                disabled={isDeleting}
                onClick={() => setDeleteDialogOpen(false)}
              >
                Cancel
              </Button>
            </DialogActions>
          </ModalDialog>
        </Modal>
      )}
    </Stack>
  );
};

export default SecurityTab;
