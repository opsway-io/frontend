import { FunctionComponent, ReactNode, useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ProductSlug } from "../api/endpoints/platform";
import { Role } from "../components/Restrict";
import useAuthenticationStore from "../hooks/authentication.store";
import { usePlatformProducts } from "../hooks/platform.query";
import { useCurrentUserRole } from "../hooks/user.query";

interface RestrictedRouteProps {
  /** Requires the current user to have at least this role in the team. */
  minRole?: Role | string;
  /** Requires a signed-in user with a selected team. */
  authenticated?: boolean;
  /** Only for signed-out users (sign in, sign up, …). */
  unauthenticated?: boolean;
  /** Requires this suite product to be enabled for the current user. */
  product?: ProductSlug;
  /** Requires the current user to be a platform owner. */
  platformOwnerOnly?: boolean;
  /** Rendered when allowed; defaults to the nested route `<Outlet />`. */
  children?: ReactNode;
}

/** Renders the guarded content: explicit children or the nested route. */
const renderAllowed = (children: ReactNode) =>
  children === undefined ? <Outlet /> : children;

const RestrictedRoute: FunctionComponent<RestrictedRouteProps> = (props) => {
  if (props.authenticated) {
    return <AuthenticatedRoute>{props.children}</AuthenticatedRoute>;
  }

  if (props.unauthenticated) {
    return <UnauthenticatedRoute>{props.children}</UnauthenticatedRoute>;
  }

  if (props.platformOwnerOnly || props.product) {
    return (
      <AuthenticatedRoute>
        <PlatformGateRoute
          product={props.product}
          platformOwnerOnly={props.platformOwnerOnly}
        >
          {props.children}
        </PlatformGateRoute>
      </AuthenticatedRoute>
    );
  }

  if (props.minRole) {
    return (
      <AuthenticatedRoute>
        <RoleRoute minRole={props.minRole}>{props.children}</RoleRoute>
      </AuthenticatedRoute>
    );
  }

  return null;
};

const AuthenticatedRoute: FunctionComponent<{ children?: ReactNode }> = ({
  children,
}) => {
  const authentication = useAuthenticationStore();
  const location = useLocation();

  if (!authentication.isAuthenticated()) {
    const returnTo = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?returnTo=${returnTo}`} replace />;
  }

  // Without a selected team only the team select / create screens are allowed.
  if (
    !authentication.currentTeamId &&
    !location.pathname.startsWith("/login/team")
  ) {
    return <Navigate to="/login/team/select" replace />;
  }

  return renderAllowed(children);
};

function isAllowedExternalReturnTo(target: string): boolean {
  try {
    const parsed = new URL(target);
    if (
      parsed.protocol === "https:" &&
      (parsed.hostname === "opsway.eu" ||
        parsed.hostname.endsWith(".opsway.eu"))
    ) {
      return !parsed.pathname.startsWith("/login");
    }
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return !parsed.pathname.startsWith("/login");
    }
    return false;
  } catch {
    return false;
  }
}

const ExternalReturnRedirect: FunctionComponent<{ to: string }> = ({ to }) => {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);
  return null;
};

const UnauthenticatedRoute: FunctionComponent<{ children?: ReactNode }> = ({
  children,
}) => {
  const authentication = useAuthenticationStore();
  const location = useLocation();

  if (authentication.isAuthenticated()) {
    const returnTo = new URLSearchParams(location.search).get("returnTo");
    if (returnTo && isAllowedExternalReturnTo(returnTo)) {
      return <ExternalReturnRedirect to={returnTo} />;
    }
    const safeInternal =
      returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")
        ? returnTo
        : "/";
    return <Navigate to={safeInternal} replace />;
  }

  return renderAllowed(children);
};

const RoleRoute: FunctionComponent<{
  minRole: Role | string;
  children?: ReactNode;
}> = ({ minRole, children }) => {
  const currentRole = useCurrentUserRole();

  if (!currentRole) {
    return null;
  }

  const requiredRole = Role.fromString(minRole.toString());
  if (requiredRole && !requiredRole.equalOrHigher(currentRole)) {
    return <Navigate to="/error/access-restricted" replace />;
  }

  return renderAllowed(children);
};

const PlatformGateRoute: FunctionComponent<{
  product?: ProductSlug;
  platformOwnerOnly?: boolean;
  children?: ReactNode;
}> = ({ product, platformOwnerOnly, children }) => {
  const { data, isPending } = usePlatformProducts();

  if (isPending) {
    return null;
  }

  if (platformOwnerOnly && !data?.isPlatformOwner) {
    return <Navigate to="/error/access-restricted" replace />;
  }

  if (product && data?.products && data.products[product] === false) {
    return <Navigate to="/error/access-restricted" replace />;
  }

  return renderAllowed(children);
};

export default RestrictedRoute;
