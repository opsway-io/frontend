import { FunctionComponent, ReactNode } from "react";
import { AiOutlineTeam } from "react-icons/ai";
import { GoBrowser, GoGraph } from "react-icons/go";
import {
  IoArrowBack,
  IoArrowForward,
  IoBookOutline,
  IoBuildOutline,
  IoCardOutline,
  IoHeartOutline,
  IoNewspaperOutline,
  IoOptionsOutline,
  IoPulseOutline,
  IoSettingsOutline,
  IoStatsChartOutline,
} from "react-icons/io5";
import { PiFireSimpleBold } from "react-icons/pi";
import { RiAlarmWarningLine } from "react-icons/ri";
import {
  getHubBillingUrl,
  getHubSettingsUrl,
  getHubTeamUrl,
} from "@opsway/shell";
import { ProductSlug } from "../../api/endpoints/platform";
import { usePlatformProducts } from "../../hooks/platform.query";
import useSidebarStore from "../../hooks/sidebar.store";
import { Restrict, Role } from "../Restrict";
import { SidebarVariant, SidebarVariantContext } from "./sidebarContext";
import SidebarContainer from "./SidebarContainer";
import SidebarItem from "./SidebarItem";
import SidebarSection from "./SidebarSection";
import SidebarSpacer from "./SidebarSpacer";

interface SidebarProps {
  variant?: SidebarVariant;
}

interface NavigationItem {
  to: string;
  text: string;
  icon: ReactNode;
  iconColor?: string;
  end?: boolean;
  /** Hide the item from users below this team role. */
  minRole?: Role;
  /** Hide the item if this product is disabled for the current user. */
  product?: ProductSlug;
  /** Only show this item to platform owners. */
  platformOwnerOnly?: boolean;
}

interface NavigationSection {
  label: string;
  items: NavigationItem[];
}

const Sidebar: FunctionComponent<SidebarProps> = ({ variant = "rail" }) => {
  const { collapsed, setCollapsed } = useSidebarStore();
  const { data: platformProducts } = usePlatformProducts();
  const isPlatformOwner = platformProducts?.isPlatformOwner ?? false;
  const isProductVisible = (product?: ProductSlug) => {
    if (!product) return true;
    if (!platformProducts?.products) return true;
    return platformProducts.products[product] !== false;
  };

  // Hub-owned Workspace & Governance links (centralized in my.opsway.eu)
  const productOrganisationSection: NavigationSection = {
    label: "Workspace (Hub)",
    items: [
      {
        to: getHubBillingUrl("monitoring"),
        text: "Usage & Billing ↗",
        icon: <IoCardOutline />,
        iconColor: "warning.400",
        minRole: Role.ADMIN,
      },
      {
        to: getHubTeamUrl(),
        text: "Team & Access ↗",
        icon: <AiOutlineTeam />,
        iconColor: "semantic.team",
      },
      {
        to: getHubSettingsUrl("general"),
        text: "Workspace Settings ↗",
        icon: <IoSettingsOutline />,
        iconColor: "semantic.team",
        minRole: Role.ADMIN,
      },
    ],
  };

  const monitoringNavigation: NavigationSection[] = [
    {
      label: "Monitoring",
      items: [
        {
          to: "/monitors",
          text: "Monitors",
          icon: <IoPulseOutline />,
          iconColor: "semantic.monitors",
        },
        {
          to: "/heartbeats",
          text: "Heartbeats",
          icon: <IoHeartOutline />,
          iconColor: "semantic.monitors",
        },
        {
          to: "/alerting",
          text: "Alerting",
          icon: <RiAlarmWarningLine />,
          iconColor: "semantic.alerting",
        },
        {
          to: "/incidents",
          text: "Incidents",
          icon: <PiFireSimpleBold />,
          iconColor: "semantic.incidents",
        },
        {
          to: "/maintenance",
          text: "Maintenance",
          icon: <IoBuildOutline />,
          iconColor: "semantic.maintenance",
        },
        {
          to: "/changelogs",
          text: "Changelogs",
          icon: <IoNewspaperOutline />,
          iconColor: "semantic.pages",
        },
        {
          to: "/status-pages",
          text: "Status Pages",
          icon: <GoBrowser />,
          iconColor: "semantic.pages",
        },
        {
          to: "/reports",
          text: "Reports",
          icon: <GoGraph />,
          iconColor: "semantic.reports",
        },
        {
          to: "/analytics",
          text: "DORA Analytics",
          icon: <IoStatsChartOutline />,
          iconColor: "semantic.reports",
        },
        {
          to: "/policies",
          text: "Retention & Policies",
          icon: <IoOptionsOutline />,
          iconColor: "semantic.monitors",
        },
        {
          to: "/info",
          text: "Product Info & Guide",
          icon: <IoBookOutline />,
          iconColor: "semantic.monitors",
        },
      ],
    },
    productOrganisationSection,
  ];

  const currentNav = monitoringNavigation;

  return (
    <SidebarVariantContext.Provider value={variant}>
      <SidebarContainer>
        {currentNav.map((section) => {
          const visibleItems = section.items.filter((item) => {
            if (item.platformOwnerOnly && !isPlatformOwner) return false;
            if (!isProductVisible(item.product)) return false;
            return true;
          });
          if (visibleItems.length === 0) return null;
          return (
            <SidebarSection key={section.label} label={section.label}>
              {visibleItems.map(({ minRole, product: _p, platformOwnerOnly: _o, ...item }) =>
                minRole ? (
                  <Restrict key={item.to} min={minRole}>
                    <SidebarItem {...item} />
                  </Restrict>
                ) : (
                  <SidebarItem key={item.to} {...item} />
                ),
              )}
            </SidebarSection>
          );
        })}

        <SidebarSpacer />

        {variant === "rail" && (
          <SidebarItem
            onClick={() => setCollapsed(!collapsed)}
            text={collapsed ? "Expand" : "Collapse"}
            icon={collapsed ? <IoArrowForward /> : <IoArrowBack />}
          />
        )}
      </SidebarContainer>
    </SidebarVariantContext.Provider>
  );
};

export default Sidebar;
