import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Stack,
  Table,
  Typography,
} from "@mui/joy";
import { useQuery } from "@tanstack/react-query";
import { FunctionComponent, useState } from "react";
import { getTeamAuditLogs } from "../../../../api/endpoints/teams";
import SettingsCard from "../../../../components/SettingsCard/SettingsCard";
import useAuthenticationStore from "../../../../hooks/authentication.store";

const PAGE_SIZE = 25;

const AuditLogsTab: FunctionComponent = () => {
  const teamId = useAuthenticationStore((state) => state.currentTeamId);
  const [page, setPage] = useState(0);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["teamAuditLogs", teamId, page],
    queryFn: () => getTeamAuditLogs(teamId!, page * PAGE_SIZE, PAGE_SIZE),
    enabled: Boolean(teamId),
  });

  const logs = data?.logs ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <SettingsCard
      title="Audit Log"
      description="Security-, access-, and billing-relevant mutations recorded across this workspace."
      headerAction={
        <Button size="sm" variant="outlined" color="neutral" onClick={() => refetch()}>
          Refresh
        </Button>
      }
    >
      {isLoading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <CircularProgress size="sm" />
        </Box>
      ) : isError ? (
        <Typography level="body-sm" color="danger">
          Failed to load workspace audit logs.
        </Typography>
      ) : logs.length === 0 ? (
        <Typography level="body-sm" textColor="text.tertiary" sx={{ py: 2 }}>
          No audit events recorded yet. Workspace mutations such as API key changes, team role updates, integrations, and billing changes will appear here automatically.
        </Typography>
      ) : (
        <Stack spacing={2}>
          <Box sx={{ overflowX: "auto" }}>
            <Table size="sm" stripe="odd" hoverRow>
              <thead>
                <tr>
                  <th style={{ width: "170px" }}>Timestamp</th>
                  <th style={{ width: "120px" }}>Resource</th>
                  <th>Action</th>
                  <th style={{ width: "150px" }}>Actor</th>
                  <th style={{ width: "130px" }}>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <Typography level="body-xs" sx={{ fontFamily: "monospace" }}>
                        {new Date(entry.createdAt).toLocaleString()}
                      </Typography>
                    </td>
                    <td>
                      <Chip size="sm" variant="soft" color="neutral">
                        {entry.resource}
                      </Chip>
                    </td>
                    <td>
                      <Typography level="body-xs" sx={{ fontFamily: "monospace" }}>
                        {entry.action}
                      </Typography>
                      {entry.details && (
                        <Typography level="body-xs" textColor="text.tertiary">
                          {entry.details}
                        </Typography>
                      )}
                    </td>
                    <td>
                      <Typography level="body-xs">
                        {entry.actorEmail || (entry.userId ? `User #${entry.userId}` : "System")}
                      </Typography>
                    </td>
                    <td>
                      <Typography level="body-xs" sx={{ fontFamily: "monospace" }}>
                        {entry.ipAddress || "—"}
                      </Typography>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Box>

          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography level="body-xs" textColor="text.tertiary">
              Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total} events
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </Stack>
          </Stack>
        </Stack>
      )}
    </SettingsCard>
  );
};

export default AuditLogsTab;
