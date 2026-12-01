import { Button, Stack } from "@mui/joy";
import { enqueueSnackbar } from "notistack";
import { FunctionComponent, useState } from "react";
import { IoSparklesOutline } from "react-icons/io5";
import { Link, useNavigate, useParams } from "react-router-dom";
import ConfirmDialog from "../../../../components/ConfirmDialog/ConfirmDialog";
import Container from "../../../../components/Container/Container";
import Placeholder from "../../../../components/Placeholder/Placeholder";
import { Restrict, Role } from "../../../../components/Restrict";
import {
  useDeleteHeartbeat,
  useHeartbeat,
} from "../../../../hooks/heartbeats.query";
import { useTriggerAgentEvent } from "../../../../hooks/suite.query";
import { getErrorMessage } from "../../../../utilities/errors";
import HeartbeatEditForm from "./components/HeartbeatEditForm";
import HeartbeatUsageCard from "./components/HeartbeatUsageCard";

const HeartbeatDetailPage: FunctionComponent = () => {
  const navigate = useNavigate();
  const { heartbeatId } = useParams();
  const id = parseInt(heartbeatId || "0", 10);

  const { data: heartbeat, isPending } = useHeartbeat(id);
  const { mutateAsync: deleteHeartbeat, isPending: isDeleting } =
    useDeleteHeartbeat();
  const triggerAgent = useTriggerAgentEvent();

  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleInvestigateHeartbeat = () => {
    if (!heartbeat) return;
    const svc = heartbeat.name.trim().toLowerCase().replace(/\s+/g, "-") || `heartbeat-${heartbeat.id}`;
    triggerAgent.mutate(
      {
        product: "monitoring",
        triggerType: "monitoring.heartbeat_missed",
        triggerSource: "MANUAL_UI",
        serviceName: svc,
        title: `Heartbeat Triage: ${heartbeat.name}`,
        summary: `Investigate heartbeat "${heartbeat.name}" (ID #${heartbeat.id}, status: ${heartbeat.status}, interval: ${heartbeat.interval}s, grace: ${heartbeat.grace}s). Check cron/worker logs and recent deploys.`,
        force: true,
      },
      {
        onSuccess: (inv) => {
          enqueueSnackbar(
            `Autonomous Agent investigation ${inv.uuid} launched for "${heartbeat.name}"`,
            { variant: "success" }
          );
        },
        onError: () => {
          enqueueSnackbar("Failed to launch Autonomous Agent investigation", {
            variant: "error",
          });
        },
      }
    );
  };

  const handleDelete = async () => {
    try {
      await deleteHeartbeat(id);
      enqueueSnackbar("Heartbeat deleted", { variant: "success" });
      navigate("..");
    } catch (err) {
      enqueueSnackbar(getErrorMessage(err, "Failed to delete"), {
        variant: "error",
      });
    }
  };

  if (isPending) {
    return (
      <Container header="Loading...">
        <Placeholder />
      </Container>
    );
  }

  if (!heartbeat) {
    return (
      <Container header="Not Found">
        <div>Heartbeat not found</div>
      </Container>
    );
  }

  return (
    <>
      <Container
        header={heartbeat.name}
        breadcrumbs={[
          <Link to="/heartbeats" key="heartbeats">
            Heartbeats
          </Link>,
          <span key="detail">{heartbeat.name}</span>,
        ]}
        primaryActions={[
          <Button
            key="investigate"
            variant="soft"
            color="primary"
            startDecorator={<IoSparklesOutline />}
            loading={triggerAgent.isPending}
            onClick={handleInvestigateHeartbeat}
          >
            Investigate with AI
          </Button>,
          <Restrict min={Role.ADMIN} key="delete">
            <Button
              color="danger"
              variant="outlined"
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </Button>
          </Restrict>,
        ]}
      >
        <Stack spacing={2}>
          <HeartbeatUsageCard heartbeat={heartbeat} />
          <HeartbeatEditForm key={heartbeat.updatedAt} heartbeat={heartbeat} />
        </Stack>
      </Container>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete Heartbeat?"
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteOpen(false)}
      >
        Are you sure you want to delete this heartbeat? This action cannot be
        undone.
      </ConfirmDialog>
    </>
  );
};

export default HeartbeatDetailPage;
