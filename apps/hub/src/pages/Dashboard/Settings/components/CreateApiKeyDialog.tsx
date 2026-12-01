import {
  Alert,
  Box,
  Button,
  Chip,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormLabel,
  Input,
  Modal,
  ModalClose,
  ModalDialog,
  Option,
  Select,
  Stack,
  Typography,
} from "@mui/joy";
import { enqueueSnackbar } from "notistack";
import { FormEvent, FunctionComponent, useState } from "react";
import { IoWarningOutline } from "react-icons/io5";
import CodeSnippet from "../../../../components/CodeSnippet/CodeSnippet";
import { useCreateApiKey } from "../../../../hooks/apikeys.query";

interface CreateApiKeyDialogProps {
  teamId: number;
  onClose: () => void;
}

const SCOPE_OPTIONS: { id: string; label: string }[] = [
  { id: "all", label: "All Access" },
  { id: "ingest", label: "Log Ingest" },
  { id: "read", label: "Read / Metrics" },
  { id: "mcp", label: "MCP Tools" },
  { id: "admin", label: "Admin" },
];

/**
 * Asks for a key name, scopes, and optional expiration, then shows the generated key once.
 */
const CreateApiKeyDialog: FunctionComponent<CreateApiKeyDialogProps> = ({
  teamId,
  onClose,
}) => {
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<string[]>(["all"]);
  const [expiresInDays, setExpiresInDays] = useState<number>(0);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const { mutate, isPending } = useCreateApiKey();

  const toggleScope = (scopeId: string) => {
    setScopes((prev) => {
      if (scopeId === "all") return ["all"];
      const withoutAll = prev.filter((s) => s !== "all");
      if (withoutAll.includes(scopeId)) {
        const next = withoutAll.filter((s) => s !== scopeId);
        return next.length > 0 ? next : ["all"];
      }
      return [...withoutAll, scopeId];
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isPending) return;

    mutate(
      {
        name: name.trim(),
        scopes,
        ...(expiresInDays > 0 ? { expiresInDays } : {}),
      },
      {
        onSuccess: (response) => setGeneratedKey(response.plaintextKey),
        onError: () => {
          enqueueSnackbar("Failed to create API key", { variant: "error" });
        },
      },
    );
  };

  return (
    // The generated key is shown only once, so require an explicit "Done".
    <Modal open onClose={generatedKey ? undefined : onClose}>
      <ModalDialog sx={{ width: 540, maxWidth: "calc(100vw - 32px)" }}>
        {!generatedKey && <ModalClose />}
        <DialogTitle>
          {generatedKey ? "Save your new API key" : "Create a new API key"}
        </DialogTitle>

        {generatedKey ? (
          <>
            <DialogContent sx={{ py: 1 }}>
              <Stack spacing={2}>
                <Alert
                  color="warning"
                  variant="soft"
                  startDecorator={<IoWarningOutline size={18} />}
                >
                  Please copy your API key and save it securely. You won&apos;t be
                  able to see it again!
                </Alert>
                <CodeSnippet code={generatedKey} />
                <Typography level="body-sm" textColor="text.secondary">
                  Use this key as a Bearer token for OTLP / HTTP log ingestion,
                  the Unified MCP Gateway (<code>/v1/mcp</code>), or Prometheus
                  metrics scraping at{" "}
                  <Box
                    component="code"
                    sx={{
                      fontFamily: "code",
                      fontSize: "0.85em",
                      px: 0.5,
                      py: 0.25,
                      borderRadius: "xs",
                      bgcolor: "background.level2",
                      color: "text.primary",
                    }}
                  >
                    /v1/teams/{teamId}/metrics/prometheus
                  </Box>
                  .
                </Typography>
              </Stack>
            </DialogContent>
            <DialogActions
              sx={{ flexDirection: "row", justifyContent: "flex-end", pt: 1 }}
            >
              <Button onClick={onClose}>Done</Button>
            </DialogActions>
          </>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "contents" }}>
            <DialogContent sx={{ py: 1 }}>
              <Stack spacing={2}>
                <Typography level="body-sm" textColor="text.secondary">
                  API keys allow programmatic access across Opsway Monitoring,
                  Log Search, Agent Context, and the Unified MCP Gateway.
                </Typography>
                <FormControl>
                  <FormLabel>Key name</FormLabel>
                  <Input
                    // oxlint-disable-next-line jsx-a11y/no-autofocus -- first field of a dialog the user just opened
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Prometheus Scraper or Log Shipper"
                  />
                </FormControl>

                <FormControl>
                  <FormLabel>Scopes</FormLabel>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                    {SCOPE_OPTIONS.map((sc) => {
                      const active = scopes.includes(sc.id);
                      return (
                        <Chip
                          key={sc.id}
                          variant={active ? "solid" : "outlined"}
                          color={active ? "primary" : "neutral"}
                          onClick={() => toggleScope(sc.id)}
                          sx={{ cursor: "pointer" }}
                        >
                          {sc.label}
                        </Chip>
                      );
                    })}
                  </Stack>
                </FormControl>

                <FormControl>
                  <FormLabel>Expiration</FormLabel>
                  <Select
                    value={expiresInDays}
                    onChange={(_, val) => setExpiresInDays(Number(val) || 0)}
                  >
                    <Option value={0}>Never expires</Option>
                    <Option value={30}>30 days</Option>
                    <Option value={90}>90 days</Option>
                    <Option value={180}>180 days</Option>
                    <Option value={365}>365 days</Option>
                  </Select>
                </FormControl>
              </Stack>
            </DialogContent>
            <DialogActions
              sx={{ flexDirection: "row", justifyContent: "flex-end", pt: 1 }}
            >
              <Button variant="plain" color="neutral" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim()} loading={isPending}>
                Generate
              </Button>
            </DialogActions>
          </form>
        )}
      </ModalDialog>
    </Modal>
  );
};

export default CreateApiKeyDialog;
