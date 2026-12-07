import {
  Box,
  Button,
  Divider,
  Sheet,
  Stack,
  Textarea,
  Typography,
} from "@mui/joy";
import moment from "moment";
import { enqueueSnackbar } from "notistack";
import { FormEvent, FunctionComponent, useMemo, useState } from "react";
import { IoChatbubbleEllipsesOutline, IoSendOutline } from "react-icons/io5";
import {
  GetIncidentResponse,
  IncidentComment,
} from "../../../../../api/endpoints/incidents";
import SettingsCard from "../../../../../components/SettingsCard/SettingsCard";
import { useCreateIncidentComment } from "../../../../../hooks/incidents.query";
import { useCurrentUser } from "../../../../../hooks/user.query";
import { getErrorMessage } from "../../../../../utilities/errors";

interface IncidentTimelineCommentsCardProps {
  incident: GetIncidentResponse;
}

const commentAuthor = (comment: IncidentComment): string => {
  if (comment.author?.displayName) return comment.author.displayName;
  if (comment.author?.email) return comment.author.email;
  if (comment.authorName) return comment.authorName;
  if (comment.userId) return `User #${comment.userId}`;
  return "Team Member";
};

const IncidentTimelineCommentsCard: FunctionComponent<
  IncidentTimelineCommentsCardProps
> = ({ incident }) => {
  const { data: currentUser } = useCurrentUser();
  const { mutateAsync: createComment, isPending } = useCreateIncidentComment();
  const [content, setContent] = useState("");
  const [localComments, setLocalComments] = useState<IncidentComment[]>([]);

  const comments = useMemo(() => {
    const serverComments = incident.comments ?? [];
    const seenIds = new Set(serverComments.map((c) => c.id));
    const merged = [
      ...serverComments,
      ...localComments.filter((c) => !seenIds.has(c.id)),
    ];
    return merged.toSorted(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
  }, [incident.comments, localComments]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;

    try {
      const created = await createComment({
        incidentId: incident.id,
        content: trimmed,
      });
      setContent("");

      if (created && typeof created === "object" && "content" in created) {
        setLocalComments((prev) => [...prev, created]);
      } else {
        setLocalComments((prev) => [
          ...prev,
          {
            id: Date.now(),
            incidentId: incident.id,
            authorName:
              currentUser?.displayName || currentUser?.email || "You",
            content: trimmed,
            createdAt: new Date().toISOString(),
          },
        ]);
      }

      enqueueSnackbar("Timeline update posted", { variant: "success" });
    } catch (err) {
      enqueueSnackbar(getErrorMessage(err, "Failed to post timeline update"), {
        variant: "error",
      });
    }
  };

  return (
    <SettingsCard
      title={
        <Stack direction="row" spacing={1} alignItems="center">
          <IoChatbubbleEllipsesOutline />
          <span>Timeline & Manual Updates</span>
        </Stack>
      }
      description="Share investigation progress, mitigation notes, and status updates with your team."
    >
      {comments.length === 0 ? (
        <Typography level="body-sm" textColor="text.tertiary">
          No manual updates posted yet. Add a note below to build the incident
          timeline.
        </Typography>
      ) : (
        <Stack spacing={1.5}>
          {comments.map((comment) => (
            <Sheet
              key={comment.id}
              variant="outlined"
              sx={{ p: 1.5, borderRadius: "md" }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                spacing={1}
                sx={{ mb: 0.75 }}
              >
                <Typography level="title-sm">
                  {commentAuthor(comment)}
                </Typography>
                <Typography level="body-xs" textColor="text.tertiary">
                  {moment(comment.createdAt).format("lll")}
                </Typography>
              </Stack>
              <Typography
                level="body-sm"
                sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
              >
                {comment.content}
              </Typography>
            </Sheet>
          ))}
        </Stack>
      )}

      <Divider />

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={1.5}>
          <Textarea
            minRows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Post an investigation update, rollback note, or mitigation status..."
            aria-label="Incident timeline update"
          />
          <Stack direction="row" justifyContent="flex-end">
            <Button
              type="submit"
              size="sm"
              startDecorator={<IoSendOutline />}
              loading={isPending}
              disabled={!content.trim()}
            >
              Post Update
            </Button>
          </Stack>
        </Stack>
      </Box>
    </SettingsCard>
  );
};

export default IncidentTimelineCommentsCard;
