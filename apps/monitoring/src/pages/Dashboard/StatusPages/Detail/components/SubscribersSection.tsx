import {
  Chip,
  IconButton,
  Sheet,
  Stack,
  Table,
  Typography,
} from "@mui/joy";
import moment from "moment";
import { enqueueSnackbar } from "notistack";
import { FunctionComponent, useState } from "react";
import { IoPeopleOutline, IoTrashOutline } from "react-icons/io5";
import { StatusPageSubscriber } from "../../../../../api/endpoints/statuspages";
import ConfirmDialog from "../../../../../components/ConfirmDialog/ConfirmDialog";
import Placeholder from "../../../../../components/Placeholder/Placeholder";
import { Restrict, Role } from "../../../../../components/Restrict";
import SettingsCard from "../../../../../components/SettingsCard/SettingsCard";
import {
  useDeleteStatusPageSubscriber,
  useStatusPageSubscribers,
} from "../../../../../hooks/statuspages.query";
import { getErrorMessage } from "../../../../../utilities/errors";

interface SubscribersSectionProps {
  statusPageId: number;
}

const SubscribersSection: FunctionComponent<SubscribersSectionProps> = ({
  statusPageId,
}) => {
  const { data, isPending, error } = useStatusPageSubscribers(statusPageId);
  const { mutateAsync: deleteSubscriber, isPending: isDeleting } =
    useDeleteStatusPageSubscriber(statusPageId);
  const [targetSubscriber, setTargetSubscriber] =
    useState<StatusPageSubscriber | null>(null);

  const subscribers = data?.subscribers ?? [];

  const handleConfirmDelete = async () => {
    if (!targetSubscriber) return;
    try {
      await deleteSubscriber(targetSubscriber.id);
      enqueueSnackbar("Subscriber removed", { variant: "success" });
      setTargetSubscriber(null);
    } catch (err) {
      enqueueSnackbar(getErrorMessage(err, "Failed to remove subscriber"), {
        variant: "error",
      });
    }
  };

  return (
    <>
      <SettingsCard
        title={
          <Stack direction="row" spacing={1} alignItems="center">
            <IoPeopleOutline />
            <span>Subscribers</span>
          </Stack>
        }
        description="Inspect and manage email, webhook, SMS, or Slack subscribers receiving updates from this status page."
        headerAction={
          !isPending && !error ? (
            <Chip size="sm" variant="soft" color="neutral">
              {subscribers.length}{" "}
              {subscribers.length === 1 ? "subscriber" : "subscribers"}
            </Chip>
          ) : undefined
        }
      >
        {isPending ? (
          <Placeholder />
        ) : error ? (
          <Typography level="body-sm" textColor="text.secondary">
            {getErrorMessage(
              error,
              "Unable to load subscribers for this status page.",
            )}
          </Typography>
        ) : subscribers.length === 0 ? (
          <Sheet
            variant="outlined"
            sx={{ borderRadius: "md", p: 3, borderStyle: "dashed" }}
          >
            <Typography
              level="body-sm"
              textColor="text.secondary"
              textAlign="center"
            >
              No subscribers yet. Visitors who subscribe on your public status
              page will appear here.
            </Typography>
          </Sheet>
        ) : (
          <Sheet variant="outlined" sx={{ borderRadius: "md", overflow: "auto" }}>
            <Table size="sm" hoverRow>
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Channel</th>
                  <th>Status</th>
                  <th>Subscribed</th>
                  <th style={{ width: 64, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((subscriber) => (
                  <tr key={subscriber.id}>
                    <td>
                      <Typography level="body-sm" fontWeight="md">
                        {subscriber.email || subscriber.destination || "—"}
                      </Typography>
                      {subscriber.email && subscriber.destination && (
                        <Typography level="body-xs" textColor="text.tertiary">
                          {subscriber.destination}
                        </Typography>
                      )}
                    </td>
                    <td>
                      <Chip size="sm" variant="soft" color="neutral">
                        {subscriber.channel || "EMAIL"}
                      </Chip>
                    </td>
                    <td>
                      <Chip
                        size="sm"
                        variant="soft"
                        color={subscriber.verified ? "success" : "warning"}
                      >
                        {subscriber.verified ? "Verified" : "Pending"}
                      </Chip>
                    </td>
                    <td>
                      <Typography level="body-xs" textColor="text.secondary">
                        {subscriber.createdAt
                          ? moment(subscriber.createdAt).format("ll")
                          : "—"}
                      </Typography>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Restrict min={Role.ADMIN}>
                        <IconButton
                          size="sm"
                          variant="plain"
                          color="danger"
                          aria-label={`Remove subscriber ${subscriber.email || subscriber.destination || subscriber.id}`}
                          onClick={() => setTargetSubscriber(subscriber)}
                        >
                          <IoTrashOutline />
                        </IconButton>
                      </Restrict>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Sheet>
        )}
      </SettingsCard>

      <ConfirmDialog
        open={Boolean(targetSubscriber)}
        title="Remove Subscriber?"
        confirmLabel="Remove"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setTargetSubscriber(null)}
      >
        Are you sure you want to remove{" "}
        {targetSubscriber?.email || targetSubscriber?.destination || "this subscriber"}{" "}
        from this status page? They will no longer receive incident updates.
      </ConfirmDialog>
    </>
  );
};

export default SubscribersSection;
