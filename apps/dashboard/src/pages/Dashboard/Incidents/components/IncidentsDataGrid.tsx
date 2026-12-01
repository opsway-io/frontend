import { Button, Chip, Stack } from "@mui/joy";
import moment from "moment";
import { FunctionComponent } from "react";
import { Link } from "react-router-dom";
import { Incident } from "../../../../api/endpoints/incidents";
import DataGrid, {
  DataGridProps,
  GridColDef,
} from "../../../../components/DataGrid/DataGrid";
import { useAcknowledgeIncident } from "../../../../hooks/incidents.query";
import { useMonitors } from "../../../../hooks/monitors.query";

interface IncidentsDataGridProps extends Omit<
  DataGridProps<Incident>,
  "columns" | "rows"
> {
  incidents?: Incident[];
  /** Called by "View details" instead of navigating to the incident page. */
  onViewClick?: (incidentId: number) => void;
}

const isAutoResolvedNeedsAck = (incident: Incident) =>
  incident.resolved && !incident.resolvedBy && !incident.acknowledged;

const statusLabel = (incident: Incident) => {
  if (!incident.resolved) return "Active";
  if (incident.resolvedBy) {
    return `Resolved by ${incident.resolvedBy.displayName}`;
  }
  return incident.acknowledged ? "Autoresolved" : "Autoresolved · Needs Ack";
};

const statusColor = (incident: Incident): "danger" | "warning" | "success" => {
  if (!incident.resolved) return "danger";
  if (isAutoResolvedNeedsAck(incident)) return "warning";
  return "success";
};

const acknowledgedLabel = (incident: Incident) => {
  if (!incident.acknowledged) return "No";
  if (incident.acknowledgedBy)
    return `By ${incident.acknowledgedBy.displayName}`;
  if (incident.acknowledgedByIntegration)
    return `By ${incident.acknowledgedByIntegration}`;
  return "Yes";
};

const durationLabel = (incident: Incident) => {
  if (!incident.resolved) return "Ongoing";
  const end = moment(incident.resolvedAt ?? incident.updatedAt);
  return moment.duration(end.diff(moment(incident.createdAt))).humanize();
};

const IncidentsDataGrid: FunctionComponent<IncidentsDataGridProps> = ({
  incidents,
  onViewClick,
  ...rest
}) => {
  const { data: monitorsData } = useMonitors();
  const acknowledgeIncident = useAcknowledgeIncident();
  const monitors = monitorsData?.monitors ?? [];

  const columns: GridColDef<Incident>[] = [
    {
      field: "monitor",
      headerName: "Monitor",
      minWidth: 140,
      flex: 1,
      renderCell: ({ row }) =>
        monitors.find((monitor) => monitor.id === row.monitorId)?.name ??
        "Unknown Monitor",
    },
    {
      field: "title",
      headerName: "Title",
      minWidth: 180,
      flex: 2,
    },
    {
      field: "status",
      headerName: "Status",
      minWidth: 150,
      renderCell: ({ row }) => (
        <Chip variant="soft" color={statusColor(row)}>
          {statusLabel(row)}
        </Chip>
      ),
    },
    {
      field: "acknowledged",
      headerName: "Acknowledged",
      minWidth: 130,
      renderCell: ({ row }) => (
        <Chip variant="soft" color={row.acknowledged ? "warning" : "neutral"}>
          {acknowledgedLabel(row)}
        </Chip>
      ),
    },
    {
      field: "createdAt",
      headerName: "Started",
      minWidth: 160,
      flex: 1,
      renderCell: ({ value }) => moment(value).format("LLL"),
    },
    {
      field: "duration",
      headerName: "Duration",
      minWidth: 110,
      flex: 1,
      valueGetter: ({ row }) => durationLabel(row),
    },
    {
      field: "actions",
      headerName: "",
      minWidth: 210,
      align: "right",
      sortable: false,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          {!row.acknowledged && (
            <Button
              variant="soft"
              color="warning"
              size="sm"
              sx={{ whiteSpace: "nowrap" }}
              loading={
                acknowledgeIncident.isPending &&
                acknowledgeIncident.variables?.incidentId === Number(row.id)
              }
              onClick={(e) => {
                e.stopPropagation();
                acknowledgeIncident.mutate({ incidentId: Number(row.id) });
              }}
            >
              Acknowledge
            </Button>
          )}
          {onViewClick ? (
            <Button
              variant="outlined"
              color="neutral"
              size="sm"
              sx={{ whiteSpace: "nowrap" }}
              onClick={(e) => {
                e.stopPropagation();
                onViewClick(Number(row.id));
              }}
            >
              View details
            </Button>
          ) : (
            <Button
              variant="outlined"
              color="neutral"
              size="sm"
              sx={{ whiteSpace: "nowrap" }}
              onClick={(e) => e.stopPropagation()}
              component={Link}
              to={`/incidents/${row.id}`}
            >
              View details
            </Button>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <DataGrid<Incident>
      autoHeight
      columns={columns}
      rows={incidents ?? []}
      disableRowSelectionOnClick
      initialState={{
        sorting: {
          sortModel: [{ field: "createdAt", sort: "desc" }],
        },
      }}
      {...rest}
    />
  );
};

export default IncidentsDataGrid;
