export type CompanyNavItem = {
  label: string;
  href: string;
};

export type CompanyNavSection = {
  id: string;
  label: string;
  href?: string;
  items: CompanyNavItem[];
};

export const companyNavSections: CompanyNavSection[] = [
  {
    id: "overview",
    label: "Dashboard",
    href: "/dashboard",
    items: [],
  },
  {
    id: "business-management",
    label: "Business Management",
    items: [
      { label: "Client Companies", href: "/clients" },
      { label: "Employees", href: "/employees" },
      { label: "Contracts & Deployments", href: "/contracts-deployments" },
      { label: "Contract Renewals", href: "/contract-renewals" },
      { label: "Departments & Locations", href: "/departments-locations" },
    ],
  },
  {
    id: "workforce-operations",
    label: "Workforce Operations",
    items: [
      { label: "Attendance & Time", href: "/attendance" },
      { label: "Leave Management", href: "/leave" },
      { label: "Employee Requests", href: "/employee-requests" },
      { label: "Performance & Appraisals", href: "/performance" },
      { label: "Training & Development", href: "/training" },
    ],
  },
  {
    id: "recruitment",
    label: "Recruitment",
    items: [
      { label: "Job Vacancies", href: "/job-vacancies" },
      { label: "Candidates", href: "/candidates" },
      { label: "AI Recruitment Assistant", href: "/ai-recruitment" },
    ],
  },
  {
    id: "payroll-finance",
    label: "Payroll & Finance",
    items: [
      { label: "Payroll", href: "/payroll" },
      { label: "Client Invoicing", href: "/client-invoicing" },
      { label: "Expenses", href: "/expenses" },
      { label: "Payments & Receivables", href: "/payments-receivables" },
      { label: "Financial Reports", href: "/financial-reports" },
    ],
  },
  {
    id: "communication",
    label: "Communication",
    items: [
      { label: "Messages", href: "/messages" },
      { label: "Notifications", href: "/notifications" },
    ],
  },
  {
    id: "administration",
    label: "Administration",
    items: [
      { label: "Reports & Analytics", href: "/reports-analytics" },
      { label: "Integrations", href: "/integrations" },
      { label: "Roles & Permissions", href: "/roles-permissions" },
      { label: "Approval Workflow", href: "/approval-workflow" },
      { label: "Company Settings", href: "/company-settings" },
    ],
  },
];

export const companyFooterLinks: CompanyNavItem[] = [
  { label: "Help & Support", href: "/help-support" },
];

/** True when pathname is the nav href or a nested route under it. */
export function isNavPathActive(pathname: string, href: string): boolean {
  if (!href) return false;
  if (pathname === href) return true;
  return pathname.startsWith(`${href}/`);
}

function bestMatchingNavItem(
  pathname: string,
  items: CompanyNavItem[],
): CompanyNavItem | undefined {
  return items
    .filter((item) => isNavPathActive(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

export function findSectionIdForPath(pathname: string): string {
  for (const section of companyNavSections) {
    if (section.href && isNavPathActive(pathname, section.href)) {
      return section.id;
    }
    if (bestMatchingNavItem(pathname, section.items)) {
      return section.id;
    }
  }
  if (bestMatchingNavItem(pathname, companyFooterLinks)) {
    return "";
  }
  return "";
}

export function findNavLabelForPath(pathname: string): string {
  for (const section of companyNavSections) {
    if (section.href && isNavPathActive(pathname, section.href)) {
      return section.label;
    }
    const item = bestMatchingNavItem(pathname, section.items);
    if (item) return `${section.label} / ${item.label}`;
  }
  const footer = bestMatchingNavItem(pathname, companyFooterLinks);
  if (footer) return footer.label;
  return "Dashboard";
}

/** Resolve a breadcrumb segment label to a navigable href when possible. */
export function findHrefForBreadcrumbLabel(label: string): string | null {
  const trimmed = label.trim();
  if (!trimmed) return null;

  if (trimmed === "Company Settings") {
    return "/company-settings";
  }
  if (trimmed === "My Profile") {
    return "/company-settings?section=my-profile";
  }

  for (const section of companyNavSections) {
    if (section.label === trimmed) {
      if (section.href) return section.href;
      return section.items[0]?.href ?? null;
    }
    const item = section.items.find((entry) => entry.label === trimmed);
    if (item) return item.href;
  }

  const footer = companyFooterLinks.find((item) => item.label === trimmed);
  if (footer) return footer.href;

  return null;
}
