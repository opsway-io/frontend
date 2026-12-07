import { Card, Chip, Stack, Tab, TabList, Tabs } from "@mui/joy";
import { FunctionComponent, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { Incident } from "../../../api/endpoints/incidents";
import Container from "../../../components/Container/Container";
import { useIncidents } from "../../../hooks/incidents.query";
import IncidentAnalyticsBar from "./components/IncidentAnalyticsBar";
import IncidentsDataGrid from "./components/IncidentsDataGrid";

type IncidentsTab = "active" | "history";

export const isUnacknowledgedAutoResolved = (incident: Incident): boolean =>
  Boolean(incident.resolved && !incident.resolvedBy && !incident.acknowledged);

const IncidentsPage: FunctionComponent = () => {
  const [tab, setTab] = useState<IncidentsTab>("active");

  const { data: activeIncidents } = useIncidents(false, 0, 100);
  const { data: resolvedIncidents } = useIncidents(true, 0, 100);

  const { requiresAttention, history } = useMemo(() => {
    const open = activeIncidents?.incidents ?? [];
    const resolved = resolvedIncidents?.incidents ?? [];

    const pendingAck = resolved.filter(isUnacknowledgedAutoResolved);
    const archived = resolved.filter((inc) => !isUnacknowledgedAutoResolved(inc));

    const combinedActive = [...open, ...pendingAck].toSorted(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    return {
      requiresAttention: combinedActive,
      history: archived,
    };
  }, [activeIncidents, resolvedIncidents]);

  const activeCount = requiresAttention.length;
  const resolvedCount = history.length;

  const incidents = tab === "active" ? requiresAttention : history;

  return (
    <>
      <Helmet>
        <title>Incidents</title>
      </Helmet>

      <Container
        header="Incidents"
        description="An overview of action required and resolved incidents across your infrastructure."
      >
        <IncidentAnalyticsBar />

        <Tabs
          value={tab}
          onChange={(_, value) => setTab(value as IncidentsTab)}
          aria-label="Incidents tabs"
        >
          <TabList>
            <Tab value="active">
              <Stack direction="row" spacing={1} alignItems="center">
                <span>Requires Attention</span>
                {activeCount > 0 && (
                  <Chip size="sm" variant="soft" color="danger">
                    {activeCount}
                  </Chip>
                )}
              </Stack>
            </Tab>
            <Tab value="history">
              <Stack direction="row" spacing={1} alignItems="center">
                <span>History</span>
                {resolvedCount > 0 && (
                  <Chip size="sm" variant="soft" color="neutral">
                    {resolvedCount}
                  </Chip>
                )}
              </Stack>
            </Tab>
          </TabList>
        </Tabs>

        <Card sx={{ p: 0, gap: 0, overflow: "hidden" }}>
          <IncidentsDataGrid key={tab} incidents={incidents} />
        </Card>
      </Container>
    </>
  );
};

export default IncidentsPage;
