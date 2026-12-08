import {
  Alert,
  Box,
  Button,
  Card,
  Container,
  FormControl,
  FormLabel,
  Grid,
  Input,
  Option,
  Select,
  Stack,
  Textarea,
  Typography,
} from "@mui/joy";
import { createLazyFileRoute } from "@tanstack/react-router";
import { FormEvent, useState } from "react";
import { Helmet } from "react-helmet";
import {
  IoChatbubblesOutline,
  IoMailOutline,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";

export const Route = createLazyFileRoute("/contact/")({
  component: Index,
});

function Index() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("general");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const targetEmail =
      topic === "support"
        ? "support@opsway.eu"
        : topic === "security"
          ? "security@opsway.eu"
          : "hello@opsway.eu";
    const subject = encodeURIComponent(
      `[Opsway ${topic.toUpperCase()}] Inquiry from ${name || email || "Website"}`,
    );
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`,
    );
    window.location.href = `mailto:${targetEmail}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <>
      <Helmet>
        <title>Contact - opsway.eu</title>
        <meta name="keywords" content="contact,support,enterprise,byoc" />
      </Helmet>

      <Container maxWidth="lg" sx={{ pt: { xs: 8, md: 12 }, pb: 10 }}>
        <Stack spacing={2} sx={{ maxWidth: 720, mb: 6 }}>
          <Typography
            level="h1"
            sx={{
              fontSize: { xs: "2rem", md: "2.75rem" },
              letterSpacing: "-0.02em",
            }}
          >
            Get in touch with Opsway
          </Typography>
          <Typography level="body-lg" textColor="text.secondary">
            Have questions about EU-hosted SaaS, Enterprise BYOC Data Planes,
            volume pricing, or technical support? Reach our engineering team
            directly.
          </Typography>
        </Stack>

        <Grid container spacing={3}>
          <Grid xs={12} md={5}>
            <Stack spacing={2.5}>
              <Card variant="outlined" sx={{ p: 3 }}>
                <Stack direction="row" spacing={2} alignItems="flex-start">
                  <IoMailOutline size={22} />
                  <Box>
                    <Typography level="title-md">Sales &amp; Enterprise</Typography>
                    <Typography
                      level="body-sm"
                      textColor="text.secondary"
                      sx={{ mt: 0.5, mb: 1 }}
                    >
                      Custom BYOC data planes, SLAs, procurement, and architecture
                      reviews.
                    </Typography>
                    <Typography
                      component="a"
                      href="mailto:hello@opsway.eu"
                      level="body-sm"
                      color="primary"
                      sx={{ textDecoration: "none", fontWeight: 600 }}
                    >
                      hello@opsway.eu
                    </Typography>
                  </Box>
                </Stack>
              </Card>

              <Card variant="outlined" sx={{ p: 3 }}>
                <Stack direction="row" spacing={2} alignItems="flex-start">
                  <IoChatbubblesOutline size={22} />
                  <Box>
                    <Typography level="title-md">Technical Support</Typography>
                    <Typography
                      level="body-sm"
                      textColor="text.secondary"
                      sx={{ mt: 0.5, mb: 1 }}
                    >
                      Monitoring probes, log shippers, MCP gateway setup, and
                      account help.
                    </Typography>
                    <Typography
                      component="a"
                      href="mailto:support@opsway.eu"
                      level="body-sm"
                      color="primary"
                      sx={{ textDecoration: "none", fontWeight: 600 }}
                    >
                      support@opsway.eu
                    </Typography>
                  </Box>
                </Stack>
              </Card>

              <Card variant="outlined" sx={{ p: 3 }}>
                <Stack direction="row" spacing={2} alignItems="flex-start">
                  <IoShieldCheckmarkOutline size={22} />
                  <Box>
                    <Typography level="title-md">Security &amp; GDPR</Typography>
                    <Typography
                      level="body-sm"
                      textColor="text.secondary"
                      sx={{ mt: 0.5, mb: 1 }}
                    >
                      Responsible disclosure, DPA requests, and EU data-residency
                      documentation.
                    </Typography>
                    <Typography
                      component="a"
                      href="mailto:security@opsway.eu"
                      level="body-sm"
                      color="primary"
                      sx={{ textDecoration: "none", fontWeight: 600 }}
                    >
                      security@opsway.eu
                    </Typography>
                  </Box>
                </Stack>
              </Card>
            </Stack>
          </Grid>

          <Grid xs={12} md={7}>
            <Card variant="outlined" sx={{ p: { xs: 2.5, md: 3.5 } }}>
              <Typography level="title-lg" sx={{ mb: 0.5 }}>
                Send us a message
              </Typography>
              <Typography level="body-sm" textColor="text.secondary" sx={{ mb: 3 }}>
                Fill in your details below to compose a pre-addressed email to the
                right Opsway team.
              </Typography>

              {submitted && (
                <Alert color="success" variant="soft" sx={{ mb: 2.5 }}>
                  Your email client has been opened with your inquiry. You can also
                  write directly to hello@opsway.eu or support@opsway.eu.
                </Alert>
              )}

              <form onSubmit={handleSubmit}>
                <Stack spacing={2}>
                  <FormControl required>
                    <FormLabel>Name</FormLabel>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ada Lovelace"
                    />
                  </FormControl>

                  <FormControl required>
                    <FormLabel>Work Email</FormLabel>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ada@company.eu"
                    />
                  </FormControl>

                  <FormControl>
                    <FormLabel>Topic</FormLabel>
                    <Select
                      value={topic}
                      onChange={(_, val) => val && setTopic(val)}
                    >
                      <Option value="general">General / Sales Inquiry</Option>
                      <Option value="enterprise">
                        Enterprise &amp; BYOC Data Plane
                      </Option>
                      <Option value="support">Technical Support</Option>
                      <Option value="security">Security / GDPR</Option>
                    </Select>
                  </FormControl>

                  <FormControl required>
                    <FormLabel>Message</FormLabel>
                    <Textarea
                      minRows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your infrastructure, team size, or question..."
                    />
                  </FormControl>

                  <Box sx={{ pt: 1 }}>
                    <Button type="submit" variant="solid" color="primary">
                      Open in Email Client
                    </Button>
                  </Box>
                </Stack>
              </form>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </>
  );
}
