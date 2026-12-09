import {
  Chip,
  IconButton,
  Sheet,
  Stack,
  Table,
  Tooltip,
  Typography,
} from "@mui/joy";
import { enqueueSnackbar } from "notistack";
import { FunctionComponent, ReactNode, useState } from "react";
import { IoTrashOutline } from "react-icons/io5";
import ConfirmDialog from "../../../../components/ConfirmDialog/ConfirmDialog";
import { useApiKeys, useDeleteApiKey } from "../../../../hooks/apikeys.query";

const MessageRow: FunctionComponent<{ children: ReactNode }> = ({
  children,
}) => (
  <tr>
    <td colSpan={7}>
      <Typography
        level="body-sm"
        textColor="text.tertiary"
        textAlign="center"
        sx={{ py: 2 }}
      >
        {children}
      </Typography>
    </td>
  </tr>
);

const formatDate = (value?: string | null, fallback = "Never") => {
  if (!value) return fallback;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString();
};

const ApiKeysTable: FunctionComponent = () => {
  const { data, isPending: isLoading } = useApiKeys();
  const { mutate: deleteApiKey, isPending: isRevoking } = useDeleteApiKey();
  const [pendingRevokeKey, setPendingRevokeKey] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const apiKeys = data?.apiKeys ?? [];

  const confirmRevoke = () => {
    if (!pendingRevokeKey) return;
    deleteApiKey(pendingRevokeKey.id, {
      onSuccess: () => {
        enqueueSnackbar("API key revoked", { variant: "success" });
        setPendingRevokeKey(null);
      },
      onError: () => {
        enqueueSnackbar("Failed to revoke API key", { variant: "error" });
      },
    });
  };

  return (
    <>
    <Sheet variant="outlined" sx={{ borderRadius: "md", overflow: "auto" }}>
      <Table
        sx={{
          minWidth: 680,
          "--TableCell-paddingX": "12px",
          "& tbody tr:last-of-type td": { borderBottom: "none" },
        }}
      >
        <thead>
          <tr>
            <th>Name</th>
            <th>Prefix</th>
            <th>Scopes</th>
            <th>Last Used</th>
            <th>Expires</th>
            <th>Created</th>
            <th style={{ width: 80, textAlign: "right" }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && <MessageRow>Loading…</MessageRow>}
          {!isLoading && apiKeys.length === 0 && (
            <MessageRow>No API keys generated yet.</MessageRow>
          )}
          {apiKeys.map((key) => (
            <tr key={key.id}>
              <td>
                <Typography level="title-sm">{key.name}</Typography>
              </td>
              <td>
                <Typography
                  level="body-xs"
                  sx={{ fontFamily: "monospace" }}
                  textColor="text.secondary"
                >
                  {key.prefix || "opsway_…"}
                </Typography>
              </td>
              <td>
                <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                  {(key.scopes && key.scopes.length > 0
                    ? key.scopes
                    : ["all"]
                  ).map((sc) => (
                    <Chip key={sc} size="sm" variant="soft" color="neutral">
                      {sc}
                    </Chip>
                  ))}
                </Stack>
              </td>
              <td>
                <Typography level="body-sm" textColor="text.secondary">
                  {formatDate(key.lastUsedAt, "Never")}
                </Typography>
              </td>
              <td>
                <Typography level="body-sm" textColor="text.secondary">
                  {formatDate(key.expiresAt, "Never")}
                </Typography>
              </td>
              <td>
                <Typography level="body-sm" textColor="text.secondary">
                  {formatDate(key.createdAt, "—")}
                </Typography>
              </td>
              <td style={{ textAlign: "right" }}>
                <Tooltip title="Revoke key">
                  <IconButton
                    variant="plain"
                    color="danger"
                    aria-label={`Revoke key ${key.name}`}
                    onClick={() =>
                      setPendingRevokeKey({ id: key.id, name: key.name })
                    }
                  >
                    <IoTrashOutline />
                  </IconButton>
                </Tooltip>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Sheet>

    <ConfirmDialog
      open={Boolean(pendingRevokeKey)}
      title="Revoke API key?"
      confirmLabel="Revoke key"
      loading={isRevoking}
      onClose={() => setPendingRevokeKey(null)}
      onConfirm={confirmRevoke}
    >
      Revoking <strong>{pendingRevokeKey?.name}</strong> will immediately break
      any shippers, scripts, or MCP clients authenticating with this key. This
      action cannot be undone.
    </ConfirmDialog>
    </>
  );
};

export default ApiKeysTable;
