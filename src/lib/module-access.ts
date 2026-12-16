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
  "/reports-analytics": ["reports"],
  "/integrations": ["integrations", "developer_api"],
  "/roles-permissions": ["administration"],
  "/approval-workflow": ["administration"],
  "/company-settings": ["administration"],
};

export function hasModule(
  entitlement: ApiOrganisationEntitlement | null | undefined,
  moduleId: string,
) {
  if (!entitlement) return true; // fail open while loading / offline
  return entitlement.modules.includes(moduleId);
}

export function hasAnyModule(
  entitlement: ApiOrganisationEntitlement | null | undefined,
  moduleIds: string[],
) {
  if (!moduleIds.length) return true;
  if (!entitlement) return true;
  return moduleIds.some((id) => entitlement.modules.includes(id));
}

export function canAccessNavHref(
  href: string,
  entitlement: ApiOrganisationEntitlement | null | undefined,
) {
  const modules = NAV_HREF_MODULES[href];
  if (!modules?.length) return true;
  return hasAnyModule(entitlement, modules);
}

export function filterNavSections(
  entitlement: ApiOrganisationEntitlement | null | undefined,
  sections: CompanyNavSection[] = companyNavSections,
): CompanyNavSection[] {
  return sections
    .map((section) => {
      if (section.href && section.items.length === 0) {
        return canAccessNavHref(section.href, entitlement) ? section : null;
      }
      const items = section.items.filter((item) =>
        canAccessNavHref(item.href, entitlement),
      );
      if (items.length === 0) return null;
      return { ...section, items };
    })
    .filter((section): section is CompanyNavSection => section !== null);
}

export function filterFooterLinks(
  entitlement: ApiOrganisationEntitlement | null | undefined,
  links: CompanyNavItem[] = companyFooterLinks,
) {
  return links.filter((item) => canAccessNavHref(item.href, entitlement));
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
