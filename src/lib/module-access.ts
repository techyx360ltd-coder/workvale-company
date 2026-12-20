import type { ApiOrganisationEntitlement } from "@/lib/api";
import {
  companyFooterLinks,
  companyNavSections,
  type CompanyNavItem,
  type CompanyNavSection,
} from "@/lib/company-nav";

/**
 * Href → module ids (any one enabled is enough).
 * Mirrors backend PRODUCT_MODULES.navHrefs; /integrations also opens for developer_api.
 */
const NAV_HREF_MODULES: Record<string, string[]> = {
  "/dashboard": ["core"],
  "/clients": ["clients"],
  "/contract-renewals": ["clients"],
  "/employees": ["workforce"],
  "/contracts-deployments": ["workforce"],
  "/departments-locations": ["workforce"],
  "/attendance": ["attendance"],
  "/leave": ["leave"],
  "/employee-requests": ["employee_requests"],
  "/performance": ["performance"],
  "/training": ["training"],
  "/job-vacancies": ["recruitment"],
  "/candidates": ["recruitment"],
  "/ai-recruitment": ["recruitment"],
  "/payroll": ["payroll"],
  "/expenses": ["expenses"],
  "/client-invoicing": ["client_billing"],
  "/payments-receivables": ["client_billing"],
  "/financial-reports": ["client_billing"],
  "/messages": ["communication"],
  "/notifications": ["communication"],
  "/help-support": ["communication"],
  "/reports": ["reports"],
  "/reports-analytics": ["reports"],
  "/audit-logs": ["administration"],
  "/integrations": ["integrations", "developer_api"],
  "/roles-permissions": ["administration"],
  "/approval-workflow": ["administration"],
  "/company-settings": ["administration"],
};

/**
 * Href → permissions (any one is enough). Mirrors the read permission each
 * screen's API needs; the API still enforces every request. Routes absent
 * here (dashboard, settings, reports) scope their own data server-side.
 */
const NAV_HREF_PERMISSIONS: Record<string, string[]> = {
  "/clients": ["clients.read"],
  "/contract-renewals": ["clients.read"],
  "/employees": ["employees.read"],
  "/contracts-deployments": ["deployments.read"],
  "/departments-locations": ["employees.read", "deployments.read", "org_structure.manage"],
  "/attendance": ["attendance.read"],
  "/leave": ["leave.read"],
  "/employee-requests": ["employee_requests.read"],
  "/performance": ["performance.read"],
  "/job-vacancies": ["vacancies.read"],
  "/candidates": ["vacancies.read"],
  "/ai-recruitment": ["vacancies.read"],
  "/payroll": ["payroll.read"],
  "/expenses": ["expenses.read"],
  "/client-invoicing": ["billing.read"],
  "/payments-receivables": ["billing.read"],
  "/financial-reports": ["billing.read"],
  "/messages": ["messages.read"],
  "/notifications": ["notifications.read"],
  "/help-support": ["support_tickets.read"],
  // Company reports need at least one of the four report read permissions.
  "/reports": ["employees.read", "clients.read", "billing.read", "payroll.read"],
  "/audit-logs": ["audit.read"],
  "/integrations": ["integrations.read"],
  "/roles-permissions": ["roles.read"],
  "/approval-workflow": ["workflows.read"],
};

/** Mirrors backend ALWAYS_ON_MODULE_IDS (modules with planGated: false). */
const ALWAYS_ON_MODULES = new Set(["core", "administration", "communication"]);

export type NavAccess = {
  entitlement: ApiOrganisationEntitlement | null | undefined;
  permissions: readonly string[] | null | undefined;
};

/** Fails closed: without a loaded entitlement only always-on modules pass. */
export function hasModule(
  entitlement: ApiOrganisationEntitlement | null | undefined,
  moduleId: string,
) {
  if (ALWAYS_ON_MODULES.has(moduleId)) return true;
  if (!entitlement) return false;
  return entitlement.modules.includes(moduleId);
}

export function hasAnyModule(
  entitlement: ApiOrganisationEntitlement | null | undefined,
  moduleIds: string[],
) {
  if (!moduleIds.length) return true;
  return moduleIds.some((id) => hasModule(entitlement, id));
}

export function hasAnyPermission(
  permissions: readonly string[] | null | undefined,
  required: readonly string[],
) {
  if (!required.length) return true;
  if (!permissions?.length) return false;
  return required.some((permission) => permissions.includes(permission));
}

export function canAccessNavHref(href: string, access: NavAccess) {
  const modules = NAV_HREF_MODULES[href] ?? [];
  const permissions = NAV_HREF_PERMISSIONS[href] ?? [];
  return (
    hasAnyModule(access.entitlement, modules) &&
    hasAnyPermission(access.permissions, permissions)
  );
}

/** Create screens need the create permission, not just read access. */
const CREATE_ROUTE_PERMISSIONS: Record<string, { modules: string[]; permissions: string[] }> = {
  "/employees/new": { modules: ["workforce"], permissions: ["employees.create"] },
  "/clients/new": { modules: ["clients"], permissions: ["clients.create"] },
  "/contracts/new": { modules: ["workforce"], permissions: ["deployments.manage"] },
  "/departments/new": { modules: ["workforce"], permissions: ["org_structure.manage"] },
  "/locations/new": { modules: ["workforce"], permissions: ["org_structure.manage"] },
  "/job-vacancies/new": { modules: ["recruitment"], permissions: ["vacancies.create"] },
};

/** Longest nav href that the pathname is, or is nested under. */
export function navHrefForPath(pathname: string): string | null {
  const hrefs = Object.keys(NAV_HREF_MODULES).filter(
    (href) => pathname === href || pathname.startsWith(`${href}/`),
  );
  return hrefs.sort((a, b) => b.length - a.length)[0] ?? null;
}

/** Route guard check; unknown paths are left to their own page logic. */
export function canAccessPath(pathname: string, access: NavAccess) {
  const createRule = CREATE_ROUTE_PERMISSIONS[pathname];
  if (createRule) {
    return (
      hasAnyModule(access.entitlement, createRule.modules) &&
      hasAnyPermission(access.permissions, createRule.permissions)
    );
  }
  const href = navHrefForPath(pathname);
  return href ? canAccessNavHref(href, access) : true;
}

export function filterNavSections(
  access: NavAccess,
  sections: CompanyNavSection[] = companyNavSections,
): CompanyNavSection[] {
  return sections
    .map((section) => {
      if (section.href && section.items.length === 0) {
        return canAccessNavHref(section.href, access) ? section : null;
      }
      const items = section.items.filter((item) =>
        canAccessNavHref(item.href, access),
      );
      if (items.length === 0) return null;
      return { ...section, items };
    })
    .filter((section): section is CompanyNavSection => section !== null);
}

export function filterFooterLinks(
  access: NavAccess,
  links: CompanyNavItem[] = companyFooterLinks,
) {
  return links.filter((item) => canAccessNavHref(item.href, access));
}

export function integrationsAccess(
  entitlement: ApiOrganisationEntitlement | null | undefined,
) {
  const integrations = hasModule(entitlement, "integrations");
  const developer = hasModule(entitlement, "developer_api");
  return {
    integrations,
    developer,
    any: integrations || developer,
    locked:
      Boolean(entitlement?.gatedModulesLocked) || (!integrations && !developer),
    lockedReason: entitlement?.gatedModulesLocked
      ? ("subscription" as const)
      : !integrations && !developer
        ? ("plan" as const)
        : null,
  };
}
