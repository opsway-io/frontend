import { Button } from "@mui/joy";
import { enqueueSnackbar } from "notistack";
import { FunctionComponent } from "react";
import { Helmet } from "react-helmet";
import { IoAdd, IoPaperPlaneOutline } from "react-icons/io5";
import { NavLink } from "react-router-dom";
import Container from "../../../components/Container/Container";
import { Restrict, Role } from "../../../components/Restrict";
import RouteTabs, { RouteTab } from "../../../components/RouteTabs/RouteTabs";
import { useSendTestAlert } from "../../../hooks/alerting.query";
import { useCurrentUserRole } from "../../../hooks/user.query";
import { getErrorMessage } from "../../../utilities/errors";

const AlertingPage: FunctionComponent = () => {
  const currentRole = useCurrentUserRole();
  const { mutateAsync: sendTestAlert, isPending: isSendingTest } =
    useSendTestAlert();

  const tabs: RouteTab[] = [{ label: "Rules", path: "/alerting" }];
  if (Role.ADMIN.equalOrHigher(currentRole)) {
    tabs.push({ label: "Escalation", path: "/alerting/escalation" });
    tabs.push({ label: "AI Agent Triggers", path: "/alerting/agent-triggers" });
  }

  const handleSendTestAlert = async () => {
    try {
      const res = await sendTestAlert();
      enqueueSnackbar(
        res?.message || "Test alert dispatched to configured channels",
        { variant: "success" },
      );
    } catch (err) {
      enqueueSnackbar(getErrorMessage(err, "Failed to send test alert"), {
        variant: "error",
      });
    }
  };

  return (
    <>
      <Helmet>
        <title>Alerting</title>
      </Helmet>

      <Container
        header="Alerting"
        description="Configure rules for notifying your team and how alerts are escalated."
        primaryActions={[
          <Restrict min={Role.ADMIN} key="add">
            <Button
              startDecorator={<IoAdd />}
              component={NavLink}
              to="/alerting/create"
            >
              Create Rule
            </Button>
          </Restrict>,
          <Restrict min={Role.ADMIN} key="test-alert">
            <Button
              variant="outlined"
              color="neutral"
              startDecorator={<IoPaperPlaneOutline />}
              loading={isSendingTest}
              onClick={handleSendTestAlert}
            >
              Send Test Alert
            </Button>
          </Restrict>,
        ]}
      >
        <RouteTabs tabs={tabs} />
      </Container>
    </>
  );
};

export default AlertingPage;
