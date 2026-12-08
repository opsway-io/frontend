import { createLazyFileRoute } from "@tanstack/react-router";
import { Helmet } from "react-helmet";
import LegalPage from "../../components/LegalPage";

export const Route = createLazyFileRoute("/gdpr/")({
  component: Index,
});

function Index() {
  return (
    <>
      <Helmet>
        <title>GDPR - opsway.eu</title>
        <meta name="keywords" content="gdpr, privacy, policy" />
      </Helmet>

      <LegalPage>
        <h1>GDPR</h1>
        <p>Last updated: January 29, 2024</p>
        <p>
          At opsway.eu, accessible from https://opsway.eu, one of our main
          priorities is the privacy of our visitors. This Privacy Policy
          document contains types of information that is collected and recorded
          by opsway.eu and how we use it.
        </p>
        <p>
          If you have additional questions or require more information about our
          Privacy Policy, do not hesitate to contact us.
        </p>
        <h2>General Data Protection Regulation (GDPR)</h2>
        <p>We are a Data Controller of your information.</p>
        <p>
          opsway legal basis for collecting and using the personal information
          described in this Privacy Policy depends on the Personal Information
          we collect and the specific context in which we collect the
          information:
        </p>
        <ul>
          <li>opsway needs to perform a contract with you</li>
          <li>You have given opsway permission to do so</li>
          <li>
            Processing your personal information is in opsway legitimate
            interests
          </li>
          <li>opsway needs to comply with the law</li>
        </ul>
        <p>
          opsway will retain your personal information only for as long as is
          necessary for the purposes set out in this Privacy Policy. We will
          retain and use your information to the extent necessary to comply with
          our legal obligations, resolve disputes, and enforce our policies.
        </p>
        <p>
          If you are a resident of the European Economic Area (EEA), you have
          certain data protection rights. If you wish to be informed what
          Personal Information we hold about you and if you want it to be
          removed from our systems, please contact us.
        </p>
        <p>
          In certain circumstances, you have the following data protection
          rights:
        </p>
        <ul>
          <li>
            The right to access, update or to delete the information we have on
            you.
          </li>
          <li>The right of rectification.</li>
          <li>The right to object.</li>
          <li>The right of restriction.</li>
          <li>The right to data portability</li>
          <li>The right to withdraw consent</li>
        </ul>
        <h2>Log Files</h2>
        <p>
          opsway.eu follows a standard procedure of using log files. These files
          log visitors when they visit websites. All hosting companies do this
          and a part of hosting services' analytics. The information collected
          by log files include internet protocol (IP) addresses, browser type,
          Internet Service Provider (ISP), date and time stamp, referring/exit
          pages, and possibly the number of clicks. These are not linked to any
          information that is personally identifiable. The purpose of the
          information is for analyzing trends, administering the site, tracking
          users' movement on the website, and gathering demographic information.
        </p>
        <h2>Cookies and Session Storage</h2>
        <p>
          opsway.eu uses strictly necessary authentication and workspace session
          cookies (such as keeping you signed in across Opsway Hub and standalone
          product subdomains) as well as preference storage. We do not sell your
          data or embed third-party advertising trackers.
        </p>
        <h2>Sub-processors and Data Residency</h2>
        <p>
          Opsway services are hosted in the European Union. Enterprise workspaces
          may additionally deploy product Data Planes inside their own cluster or
          VPC via an outbound reverse tunnel so raw telemetry never leaves
          customer infrastructure. For a current sub-processor list or DPA, email
          security@opsway.eu.
        </p>
        <h2>Children's Information</h2>
        <p>
          Another part of our priority is adding protection for children while
          using the internet. We encourage parents and guardians to observe,
          participate in, and/or monitor and guide their online activity.
        </p>
        <p>
          opsway.eu does not knowingly collect any Personal Identifiable
          Information from children under the age of 13. If you think that your
          child provided this kind of information on our website, we strongly
          encourage you to contact us immediately and we will do our best
          efforts to promptly remove such information from our records.
        </p>
        <h2>Online Privacy Policy Only</h2>
        <p>
          Our Privacy Policy applies only to our online activities and is valid
          for visitors to our website with regards to the information that they
          shared and/or collect in opsway.eu. This policy is not applicable to
          any information collected offline or via channels other than this
          website.
        </p>
        <h2>Consent</h2>
        <p>
          By using our website, you hereby consent to our Privacy Policy and
          agree to its terms.
        </p>
      </LegalPage>
    </>
  );
}
