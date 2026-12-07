import {
  Box,
  Button,
  Divider,
  FormControl,
  FormHelperText,
  FormLabel,
  Input,
  Sheet,
  Stack,
  Textarea,
  Typography,
} from "@mui/joy";
import { enqueueSnackbar } from "notistack";
import { ChangeEvent, FunctionComponent, useRef } from "react";
import { Control, Controller } from "react-hook-form";
import { IoCloudUploadOutline, IoCloseOutline } from "react-icons/io5";
import {
  RadioCard,
  RadioCardGroup,
} from "../../../../../components/RadioCard/RadioCard";
import SettingsCard from "../../../../../components/SettingsCard/SettingsCard";
import SettingsSubheader from "../../../../../components/SettingsCard/SettingsSubheader";
import { DEFAULT_LAYOUT, StatusPageFormValues } from "../../statusPageForm";
import SwitchField from "./SwitchField";

const MAX_LOGO_SIZE_BYTES = 512 * 1024;

const secondaryUrlFields: {
  name: "logoLink" | "faviconUrl" | "supportUrl";
  label: string;
  placeholder: string;
  helperText?: string;
}[] = [
  { name: "logoLink", label: "Logo link", placeholder: "https://" },
  { name: "faviconUrl", label: "Favicon URL", placeholder: "https://" },
  {
    name: "supportUrl",
    label: "Support URL",
    placeholder: "mailto:support@example.com",
    helperText: "E.g. mailto:support@example.com or a link to your help desk.",
  },
];

const layouts = [
  {
    value: "STATS",
    label: "All the stats!",
    description: "This will show all the stats on the status page available.",
  },
  {
    value: "COMPACT",
    label: "Compact",
    description:
      "This will show only the most important stats on the status page in a compact way.",
  },
  {
    value: "SIMPLE",
    label: "Simple",
    description:
      "This will show only the name and operational status in a simple way.",
  },
];

const codeFields: {
  name: "customCss" | "headerHtml" | "footerHtml" | "customComponentsHtml";
  label: string;
  placeholder: string;
  minRows: number;
}[] = [
  {
    name: "customCss",
    label: "Custom CSS overrides",
    placeholder: "/* Add your custom styles here */",
    minRows: 4,
  },
  {
    name: "headerHtml",
    label: "Custom Header HTML",
    placeholder: "<!-- Custom header banner, scripts, or meta tags -->",
    minRows: 3,
  },
  {
    name: "footerHtml",
    label: "Custom Footer HTML",
    placeholder: "<!-- Custom footer links, scripts, etc. -->",
    minRows: 3,
  },
  {
    name: "customComponentsHtml",
    label: "Custom Components HTML",
    placeholder: "<!-- Add any HTML components here -->",
    minRows: 4,
  },
];

interface LookAndFeelSectionProps {
  control: Control<StatusPageFormValues>;
}

const LookAndFeelSection: FunctionComponent<LookAndFeelSectionProps> = ({
  control,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <SettingsCard
      title="Look and feel"
      description="The visual style and components of the status page."
    >
      <SettingsSubheader
        title="Header"
        description="The header is the top part of the status page which contains the logo and title."
      />

      <Controller
        name="logoUrl"
        control={control}
        render={({ field }) => {
          const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;

            if (!file.type.startsWith("image/")) {
              enqueueSnackbar("Please choose an image file.", {
                variant: "warning",
              });
              return;
            }

            if (file.size > MAX_LOGO_SIZE_BYTES) {
              enqueueSnackbar("Logo image must be 512KB or smaller.", {
                variant: "warning",
              });
              return;
            }

            const reader = new FileReader();
            reader.addEventListener("load", () => {
              if (typeof reader.result === "string") {
                field.onChange(reader.result);
                enqueueSnackbar("Logo image loaded. Save to apply changes.", {
                  variant: "success",
                });
              }
            });
            reader.addEventListener("error", () => {
              enqueueSnackbar("Failed to read logo image file.", {
                variant: "error",
              });
            });
            reader.readAsDataURL(file);
          };

          return (
            <FormControl>
              <FormLabel>Logo URL</FormLabel>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                alignItems={{ xs: "stretch", sm: "center" }}
              >
                <Input
                  {...field}
                  placeholder="https://"
                  sx={{ flex: 1 }}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={handleFileChange}
                  aria-label="Upload status page logo image"
                />
                <Button
                  type="button"
                  variant="outlined"
                  color="neutral"
                  startDecorator={<IoCloudUploadOutline />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload Image
                </Button>
                {field.value && (
                  <Button
                    type="button"
                    variant="plain"
                    color="neutral"
                    startDecorator={<IoCloseOutline />}
                    onClick={() => field.onChange("")}
                  >
                    Clear
                  </Button>
                )}
              </Stack>
              <FormHelperText>
                Paste a hosted image URL or upload an image (PNG, SVG, JPG, WebP
                up to 512KB).
              </FormHelperText>
              {field.value && (
                <Sheet
                  variant="soft"
                  sx={{
                    mt: 1,
                    p: 1.5,
                    borderRadius: "md",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 1.5,
                    width: "fit-content",
                  }}
                >
                  <Box
                    component="img"
                    src={field.value}
                    alt="Status page logo preview"
                    sx={{
                      maxHeight: 40,
                      maxWidth: 180,
                      objectFit: "contain",
                      borderRadius: "xs",
                    }}
                  />
                  <Typography level="body-xs" textColor="text.tertiary">
                    Logo preview
                  </Typography>
                </Sheet>
              )}
            </FormControl>
          );
        }}
      />

      {secondaryUrlFields.map(({ name, label, placeholder, helperText }) => (
        <Controller
          key={name}
          name={name}
          control={control}
          render={({ field }) => (
            <FormControl>
              <FormLabel>{label}</FormLabel>
              <Input {...field} placeholder={placeholder} />
              {helperText && <FormHelperText>{helperText}</FormHelperText>}
            </FormControl>
          )}
        />
      ))}

      <Divider />

      <SettingsSubheader
        title="Body"
        description="The body is the main part of the status page which contains the status of the monitored services."
      />

      <Controller
        name="layout"
        control={control}
        render={({ field }) => (
          <RadioCardGroup
            defaultValue={DEFAULT_LAYOUT}
            value={field.value}
            onChange={(e) => field.onChange(e.target.value)}
          >
            {layouts.map((layout) => (
              <RadioCard key={layout.value} {...layout} />
            ))}
          </RadioCardGroup>
        )}
      />

      <Divider />

      <SettingsSubheader
        title="Branding & CSS"
        description="Customize the branding and inject custom HTML/CSS styles on your status page."
      />

      <SwitchField
        control={control}
        name="showBranding"
        label="Show Opsway Branding"
      />

      {codeFields.map(({ name, label, placeholder, minRows }) => (
        <Controller
          key={name}
          name={name}
          control={control}
          render={({ field }) => (
            <FormControl>
              <FormLabel>{label}</FormLabel>
              <Textarea
                {...field}
                minRows={minRows}
                placeholder={placeholder}
                sx={{ fontFamily: "code", fontSize: "sm" }}
              />
            </FormControl>
          )}
        />
      ))}
    </SettingsCard>
  );
};

export default LookAndFeelSection;
