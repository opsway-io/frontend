import { Button, Chip, Stack, Typography } from "@mui/joy";
import { enqueueSnackbar } from "notistack";
import { FunctionComponent, ReactNode, useState } from "react";
import {
  IoDownloadOutline,
  IoPrintOutline,
  IoTrashOutline,
} from "react-icons/io5";
import { useNavigate } from "react-router-dom";
import { ReportDetail } from "../../../../../api/endpoints/reports";
import ConfirmDialog from "../../../../../components/ConfirmDialog/ConfirmDialog";
import { Restrict, Role } from "../../../../../components/Restrict";
import { useDeleteReport } from "../../../../../hooks/reports.query";
import { getErrorMessage } from "../../../../../utilities/errors";
import { reportStatusColor } from "../../reportStatus";
import { downloadReportJson } from "../reportSummary";
import ReportBackButton from "./ReportBackButton";

interface ReportDetailHeaderProps {
  /** Without a report only the back button and `title` are shown. */
  report?: ReportDetail;
  title: ReactNode;
}

const ReportDetailHeader: FunctionComponent<ReportDetailHeaderProps> = ({
  report,
  title,
}) => {
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { mutateAsync: deleteReport, isPending: isDeleting } =
    useDeleteReport();

  const handleDelete = async () => {
    if (!report) return;
    try {
      await deleteReport(report.id);
      enqueueSnackbar("Report deleted", { variant: "success" });
      setConfirmOpen(false);
      navigate("/reports");
    } catch (err) {
      enqueueSnackbar(getErrorMessage(err, "Failed to delete report"), {
        variant: "error",
      });
    }
  };

  return (
    <>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        gap={2}
        width="100%"
      >
        <Stack direction="row" alignItems="center" spacing={1.5} flexWrap="wrap">
          <span className="no-print">
            <ReportBackButton />
          </span>
          <Typography level="h4">{title}</Typography>
          {report && (
            <>
              <Chip variant="soft" color="info">
                {report.type}
              </Chip>
              <Chip variant="soft" color={reportStatusColor(report.status)}>
                {report.status}
              </Chip>
            </>
          )}
        </Stack>
        {report && (
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
            className="no-print"
          >
            <Button
              variant="outlined"
              color="neutral"
              startDecorator={<IoPrintOutline />}
              onClick={() => window.print()}
              disabled={report.status !== "COMPLETED"}
            >
              Export PDF
            </Button>
            <Button
              startDecorator={<IoDownloadOutline />}
              onClick={() => report.data && downloadReportJson(report)}
              disabled={report.status !== "COMPLETED"}
            >
              Download JSON
            </Button>
            <Restrict min={Role.ADMIN}>
              <Button
                variant="outlined"
                color="danger"
                startDecorator={<IoTrashOutline />}
                onClick={() => setConfirmOpen(true)}
              >
                Delete
              </Button>
            </Restrict>
          </Stack>
        )}
      </Stack>

      {report && (
        <ConfirmDialog
          open={confirmOpen}
          title="Delete Report?"
          confirmLabel="Delete"
          loading={isDeleting}
          onConfirm={handleDelete}
          onClose={() => setConfirmOpen(false)}
        >
          Are you sure you want to permanently delete Report #{report.id}? This
          action cannot be undone.
        </ConfirmDialog>
      )}
    </>
  );
};

export default ReportDetailHeader;
