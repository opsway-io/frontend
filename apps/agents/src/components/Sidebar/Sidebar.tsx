import { FunctionComponent, ReactNode } from "react";
import { AiOutlineTeam } from "react-icons/ai";
import {
  IoArrowBack,
  IoArrowForward,
  IoBookOutline,
  IoBuildOutline,
  IoCardOutline,
  IoSettingsOutline,
  IoSparklesOutline,
  IoTerminalOutline,
} from "react-icons/io5";
import { RiAlarmWarningLine } from "react-icons/ri";
import { useLocation } from "react-router-dom";
import {
  getHubBillingUrl,
  getHubSettingsUrl,
  getHubTeamUrl,
} from "@opsway/shell";
import { ProductSlug } from "../../api/endpoints/platform";
import { usePlatformProducts } from "../../hooks/platform.query";
import useSidebarStore from "../../hooks/sidebar.store";
import { resolveAgentTab } from "../../routes/agentTabs";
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
  /** Explicit active state override (used to disambiguate query-parameter routes). */
  active?: boolean;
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
  const location = useLocation();
  const isPlatformOwner = platformProducts?.isPlatformOwner ?? false;
  const isProductVisible = (product?: ProductSlug) => {
    if (!product) return true;
    if (!platformProducts?.products) return true;
    return platformProducts.products[product] !== false;
  };

  const activeTab = resolveAgentTab(location.pathname, location.search);

  const productOrganisationSection: NavigationSection = {
    label: "Workspace (Hub)",
    items: [
      {
        to: getHubBillingUrl("managed_agent"),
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

  const agentsNavigation: NavigationSection[] = [
    {
      label: "Autonomous Agents",
      items: [
        {
          to: "/",
          active: activeTab === "investigations",
          text: "Investigations",
          icon: <IoSparklesOutline />,
          iconColor: "warning.400",
        },
        {
          to: "/?tab=triggers",
          active: activeTab === "triggers",
          text: "Trigger Rules",
          icon: <RiAlarmWarningLine />,
          iconColor: "semantic.alerting",
        },
        {
          to: "/?tab=policies",
          active: activeTab === "policies",
          text: "Policies & BYO-LLM",
          icon: <IoBuildOutline />,
          iconColor: "info",
        },
        {
          to: "/?tab=gateway",
          active: activeTab === "gateway",
          text: "MCP Gateway",
          icon: <IoTerminalOutline />,
          iconColor: "info",
        },
        {
          to: "/info",
          active: activeTab === "guide",
          text: "Product Info & Guide",
          icon: <IoBookOutline />,
          iconColor: "warning.400",
        },
      ],
    },
    productOrganisationSection,
  ];

  return (
    <SidebarVariantContext.Provider value={variant}>
      <SidebarContainer>
        {agentsNavigation.map((section) => {
          const visibleItems = section.items.filter((item) => {
            if (item.platformOwnerOnly && !isPlatformOwner) return false;
            if (!isProductVisible(item.product)) return false;
            return true;
          });
          if (visibleItems.length === 0) return null;
          return (
            <SidebarSection key={section.label} label={section.label}>
              {visibleItems.map(
                ({ minRole, product: _p, platformOwnerOnly: _o, ...item }) =>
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
