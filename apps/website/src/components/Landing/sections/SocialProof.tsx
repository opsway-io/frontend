import { Box, Chip, Container, Typography } from "@mui/joy";
import { FunctionComponent } from "react";

const platformHighlights: { label: string; detail: string }[] = [
  { label: "EU-Hosted", detail: "GDPR-aligned infrastructure in DE & DK" },
  { label: "Dual-Mode BYOC", detail: "Managed SaaS or outbound reverse tunnel" },
  { label: "Open Standards", detail: "OTLP, Prometheus, Grafana Loki & FastMCP" },
  { label: "Zero Lock-In", detail: "Terraform provider & Helm charts included" },
];

const SocialProof: FunctionComponent = () => (
  <Container maxWidth="lg" sx={{ pt: { xs: 8, md: 10 } }}>
    <Typography
      level="body-md"
      fontWeight={500}
      textColor="text.tertiary"
      textAlign="center"
      sx={{ mb: { xs: 3, md: 4 } }}
    >
      Built for European engineering &amp; SRE teams on open observability standards
    </Typography>
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
        gap: 2,
      }}
    >
      {platformHighlights.map((item) => (
        <Box
          key={item.label}
          sx={{
            p: 2,
            borderRadius: "lg",
            border: "1px solid",
            borderColor: "divider",
            bgcolor: "background.surface",
            textAlign: "center",
          }}
        >
          <Chip size="sm" variant="soft" color="primary" sx={{ mb: 1 }}>
            {item.label}
          </Chip>
          <Typography level="body-xs" textColor="text.secondary">
            {item.detail}
          </Typography>
        </Box>
      ))}
    </Box>
  </Container>
);

export default SocialProof;
