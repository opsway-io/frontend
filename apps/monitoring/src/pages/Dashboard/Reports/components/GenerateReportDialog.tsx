import {
  Button,
  Checkbox,
  FormControl,
  FormLabel,
  Input,
  Option,
  Select,
  Stack,
  Typography,
} from "@mui/joy";
import { FunctionComponent, useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useCreateReport } from "../../../../hooks/reports.query";
import {
  IPostReportRequest,
  ReportSection,
} from "../../../../api/endpoints/reports";
import { enqueueSnackbar } from "notistack";
import moment from "moment";
import {
  Dialog,
  DialogActions,
  DialogContent,
} from "../../../../components/Dialog/Dialog";
import { getErrorMessage } from "../../../../utilities/errors";
import { ReportType } from "../reportTypes";

interface GenerateReportDialogProps {
  open: boolean;
  onClose: () => void;
  defaultReportType?: ReportType;
}

const ALL_SECTIONS: { value: ReportSection; label: string }[] = [
  { value: "UPTIME", label: "Uptime overview" },
  { value: "PERFORMANCE", label: "Performance overview" },
  { value: "INCIDENT", label: "Incident overview" },
];

/** The last month up to today. */
const defaultValues = (reportType: ReportType): IPostReportRequest => ({
  reportType,
  sections: ["UPTIME", "PERFORMANCE", "INCIDENT"],
  start: moment().subtract(1, "months").format("YYYY-MM-DD"),
  end: moment().format("YYYY-MM-DD"),
});

const GenerateReportDialog: FunctionComponent<GenerateReportDialogProps> = ({
  open,
  onClose,
  defaultReportType = "UPTIME",
}) => {
  const { mutateAsync: createReport, isPending: isLoading } = useCreateReport();

  const { control, handleSubmit, reset } = useForm<IPostReportRequest>({
    defaultValues: defaultValues(defaultReportType),
  });

  useEffect(() => {
    if (open) {
      reset(defaultValues(defaultReportType));
    }
  }, [open, defaultReportType, reset]);

  const selectedReportType = useWatch({ control, name: "reportType" });
  const selectedSections = useWatch({ control, name: "sections" }) ?? [];

  // The type is fixed when picked from a specific (non uptime) report card.
  const canChangeType =
    defaultReportType === "CUSTOM" || defaultReportType === "UPTIME";

  const onSubmit = async (data: IPostReportRequest) => {
    if (
      data.reportType === "CUSTOM" &&
      (!data.sections || data.sections.length === 0)
    ) {
      enqueueSnackbar("Select at least one section for a custom report", {
        variant: "warning",
      });
      return;
    }

    try {
      await createReport({
        reportType: data.reportType,
        ...(data.reportType === "CUSTOM" ? { sections: data.sections } : {}),
        start: moment(data.start).startOf("day").toISOString(),
        end: moment(data.end).endOf("day").toISOString(),
      });
      enqueueSnackbar("Report generated successfully", { variant: "success" });
      onClose();
    } catch (err) {
      enqueueSnackbar(getErrorMessage(err, "Failed to generate report"), {
        variant: "error",
      });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Generate Report" maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent>
          <Typography level="body-sm" textColor="text.secondary" sx={{ mb: 2 }}>
            Generate a new report for the specified date range. The report will
            be available in the previous reports list shortly.
          </Typography>
          <Stack spacing={2}>
            <Controller
              name="reportType"
              control={control}
              rules={{ required: true }}
              render={({ field }) => (
                <FormControl required disabled={!canChangeType}>
                  <FormLabel>Report Type</FormLabel>
                  <Select
                    name={field.name}
                    value={field.value}
                    onChange={(_, value) => field.onChange(value)}
                    onBlur={field.onBlur}
                  >
                    <Option value="UPTIME">Uptime overview</Option>
                    <Option value="PERFORMANCE">Performance overview</Option>
                    <Option value="INCIDENT">Incident overview</Option>
                    <Option value="ALL">All in!</Option>
                    <Option value="CUSTOM">Custom report</Option>
                  </Select>
                </FormControl>
              )}
            />

            {selectedReportType === "CUSTOM" && (
              <Controller
                name="sections"
                control={control}
                render={({ field }) => {
                  const current = field.value ?? [];
                  const toggle = (section: ReportSection) => {
                    if (current.includes(section)) {
                      field.onChange(current.filter((s) => s !== section));
                    } else {
                      field.onChange([...current, section]);
                    }
                  };

                  return (
                    <FormControl required>
                      <FormLabel>Included Sections</FormLabel>
                      <Stack spacing={1} sx={{ mt: 0.5 }}>
                        {ALL_SECTIONS.map((opt) => (
                          <Checkbox
                            key={opt.value}
                            label={opt.label}
                            checked={current.includes(opt.value)}
                            onChange={() => toggle(opt.value)}
                          />
                        ))}
                      </Stack>
                    </FormControl>
                  );
                }}
              />
            )}

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <Controller
                name="start"
                control={control}
                rules={{ required: true }}
                render={({ field }) => (
                  <FormControl required sx={{ flex: 1 }}>
                    <FormLabel>Start Date</FormLabel>
                    <Input {...field} type="date" />
                  </FormControl>
                )}
              />

              <Controller
                name="end"
                control={control}
                rules={{ required: true }}
                render={({ field }) => (
                  <FormControl required sx={{ flex: 1 }}>
                    <FormLabel>End Date</FormLabel>
                    <Input {...field} type="date" />
                  </FormControl>
                )}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            variant="plain"
            color="neutral"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            loading={isLoading}
            disabled={
              selectedReportType === "CUSTOM" && selectedSections.length === 0
            }
          >
            Generate
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default GenerateReportDialog;
