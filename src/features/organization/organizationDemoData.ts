export type OrganizationPosition = {
  id: string
  positionId: string
  /** Only used while migrating older saved trees that stored a title directly. */
  legacyPositionName?: string
  areaOrUnit?: string
  employeeCount: number
  children: OrganizationPosition[]
}

export type OrganizationPositionSeed = { id: string; position: string; areaOrUnit?: string; employeeCount: number; children: OrganizationPositionSeed[] }
const position = (id: string, title: string, employeeCount: number, children: OrganizationPositionSeed[] = []): OrganizationPositionSeed => ({ id, position: title, employeeCount, children })

export const companyOrganization: OrganizationPositionSeed[] = [
  position('board-commissioners', 'Board of Commissioners', 5, [
    position('president-director', 'President Director / CEO', 1, [
      position('coo', 'Chief Operating Officer (COO)', 1, [
        position('vp-marketplace-operations', 'VP Marketplace Operations', 1, [
          position('director-seller-operations', 'Director Seller Operations', 1, [
            position('seller-onboarding-manager', 'Seller Onboarding Manager', 4, [position('onboarding-team-lead', 'Onboarding Team Lead', 6, [position('seller-onboarding-specialist', 'Seller Onboarding Specialists', 42)])]),
            position('seller-education-manager', 'Seller Education Manager', 3, [position('training-lead', 'Training Leads', 5, [position('seller-education-specialist', 'Seller Education Specialists', 34)])]),
            position('seller-support-operations-manager', 'Seller Support Operations Manager', 5, [position('seller-support-team-lead', 'Seller Support Team Leads', 12, [position('seller-support-agent', 'Seller Support Agents', 96)])]),
          ]),
          position('director-category-operations', 'Director Category Operations', 1, [position('category-operations-manager', 'Category Operations Managers', 8, [position('category-operations-lead', 'Category Leads', 24, [position('category-specialist', 'Category Specialists', 118)])])]),
          position('director-trust-safety-operations', 'Director Trust & Safety Operations', 1, [
            position('fraud-operations-manager', 'Fraud Operations Managers', 4, [position('fraud-team-lead', 'Fraud Operations Team Leads', 9, [position('fraud-analyst', 'Fraud Analysts', 74)])]),
            position('content-moderation-manager', 'Content Moderation Managers', 5, [position('moderation-team-lead', 'Moderation Team Leads', 14, [position('moderation-specialist', 'Moderation Specialists', 132)])]),
          ]),
        ]),
        position('vp-fulfillment-logistics', 'VP Fulfillment & Logistics', 1, [
          position('director-fulfillment-operations', 'Director Fulfillment Operations', 1, [position('regional-fulfillment-manager', 'Regional Fulfillment Managers', 6, [position('site-manager', 'Site Managers', 31, [position('warehouse-lead', 'Warehouse Leads', 104, [position('warehouse-associate', 'Warehouse Associates', 1860)])])])]),
          position('director-logistics-partnerships', 'Director Logistics Partnerships', 1, [position('logistics-partnership-manager', 'Partnership Managers', 12, [position('logistics-specialist', 'Logistics Specialists', 58)])]),
          position('director-last-mile-operations', 'Director Last-Mile Operations', 1, [position('last-mile-area-manager', 'Area Managers', 18, [position('city-operations-lead', 'City Operations Leads', 46, [position('field-operations-staff', 'Field Operations Staff', 740)])])]),
        ]),
        position('vp-customer-experience', 'VP Customer Experience', 1, [
          position('customer-support-director', 'Customer Support Director', 1, [position('customer-support-manager', 'Support Managers', 14, [position('customer-support-team-lead', 'Support Team Leads', 58, [position('customer-support-specialist', 'Customer Support Specialists', 486)])])]),
          position('customer-experience-quality-director', 'Customer Experience Quality Director', 1, [position('quality-manager', 'Quality Managers', 8, [position('qa-analyst', 'QA Analysts', 52)])]),
        ]),
      ]),
      position('cto', 'Chief Technology Officer (CTO)', 1, [
        position('vp-engineering', 'VP Engineering', 1, [
          position('director-marketplace-engineering', 'Director Marketplace Engineering', 1, [position('marketplace-engineering-manager', 'Engineering Managers', 12, [position('marketplace-tech-lead', 'Tech Leads', 37, [position('senior-engineer', 'Senior Engineers', 112), position('mid-level-engineer', 'Mid-level Engineers', 168), position('junior-engineer', 'Junior Engineers', 74)])])]),
          position('director-payments-engineering', 'Director Payments Engineering', 1, [position('payments-engineering-manager', 'Engineering Managers', 5, [position('payments-tech-lead', 'Tech Leads', 14, [position('payments-engineer', 'Payments Engineers', 63)])])]),
          position('director-platform-infrastructure', 'Director Platform & Infrastructure', 1, [position('infrastructure-manager', 'Infrastructure Managers', 7, [position('sre-engineer', 'Site Reliability Engineers', 48), position('platform-engineer', 'Platform Engineers', 42)])]),
          position('director-security-engineering', 'Director Security Engineering', 1, [position('security-manager', 'Security Managers', 4, [position('security-engineer', 'Security Engineers', 31)])]),
        ]),
        position('vp-product', 'VP Product', 1, [
          position('director-buyer-experience', 'Director Buyer Experience', 1, [position('buyer-product-manager', 'Product Managers', 12, [position('buyer-product-owner', 'Product Owners', 18)])]),
          position('director-seller-experience', 'Director Seller Experience', 1, [position('seller-product-manager', 'Product Managers', 9, [position('seller-product-owner', 'Product Owners', 14)])]),
          position('director-product-design', 'Director Product Design', 1, [position('design-manager', 'Design Managers', 5, [position('ux-researcher', 'UX Researchers', 18), position('product-designer', 'Product Designers', 46)])]),
        ]),
        position('vp-data-ai', 'VP Data & AI', 1, [
          position('director-data-platform', 'Director Data Platform', 1, [position('data-engineering-manager', 'Data Engineering Managers', 6, [position('data-engineer', 'Data Engineers', 54)])]),
          position('director-analytics', 'Director Analytics', 1, [position('analytics-manager', 'Analytics Managers', 5, [position('data-analyst', 'Data Analysts', 48)])]),
          position('director-ai-ml', 'Director AI & Machine Learning', 1, [position('ml-manager', 'ML Managers', 4, [position('data-scientist', 'Data Scientists', 24), position('ml-engineer', 'ML Engineers', 36)])]),
        ]),
        position('vp-it-corporate-systems', 'VP IT & Corporate Systems', 1, [position('it-manager', 'IT Managers', 7, [position('it-support-specialist', 'IT Support Specialists', 58), position('systems-specialist', 'Systems Specialists', 22)])]),
      ]),
      position('cfo', 'Chief Financial Officer (CFO)', 1, [
        position('vp-finance', 'VP Finance', 1, [
          position('director-fpa', 'Director Financial Planning & Analysis', 1, [position('fpa-manager', 'FP&A Managers', 5, [position('fpa-analyst', 'FP&A Analysts', 32)])]),
          position('director-accounting', 'Director Accounting', 1, [position('accounting-manager', 'Accounting Managers', 6, [position('accountant', 'Accountants', 45)])]),
          position('director-treasury-tax', 'Director Treasury & Tax', 1, [position('treasury-tax-manager', 'Treasury and Tax Managers', 4, [position('treasury-tax-specialist', 'Treasury & Tax Specialists', 27)])]),
        ]),
        position('vp-procurement', 'VP Procurement', 1, [position('procurement-manager', 'Procurement Managers', 5, [position('procurement-specialist', 'Procurement Specialists', 29)])]),
      ]),
      position('cco', 'Chief Commercial Officer (CCO)', 1, [
        position('vp-commercial', 'VP Commercial', 1, [
          position('director-strategic-partnerships', 'Director Strategic Partnerships', 1, [position('strategic-partnership-manager', 'Partnership Managers', 8, [position('partnership-lead', 'Partnership Leads', 22, [position('partnership-specialist', 'Partnership Specialists', 88)])])]),
          position('director-key-accounts', 'Director Key Accounts', 1, [position('account-manager', 'Account Managers', 18, [position('key-account-specialist', 'Key Account Specialists', 74)])]),
          position('director-category-growth', 'Director Category Growth', 1, [position('category-manager', 'Category Managers', 11, [position('category-growth-specialist', 'Category Growth Specialists', 63)])]),
        ]),
        position('vp-marketing', 'VP Marketing', 1, [
          position('director-brand-marketing', 'Director Brand Marketing', 1, [position('brand-manager', 'Brand Managers', 6, [position('marketing-specialist', 'Marketing Specialists', 34)])]),
          position('director-growth-marketing', 'Director Growth Marketing', 1, [position('growth-manager', 'Growth Managers', 7, [position('performance-marketer', 'Performance Marketers', 42)])]),
          position('director-communications', 'Director Communications', 1, [position('communications-manager', 'Communications Managers', 4, [position('pr-content-specialist', 'PR & Content Specialists', 25)])]),
        ]),
        position('vp-business-development', 'VP Business Development', 1, [position('business-development-manager', 'Business Development Managers', 9, [position('business-development-specialist', 'Business Development Specialists', 38)])]),
      ]),
      position('cpo', 'Chief People Officer (CPO)', 1, [
        position('vp-human-resources', 'VP Human Resources', 1, [
          position('hrbp-director', 'HR Business Partner Director', 1, [position('regional-hrbp', 'Regional HRBPs', 7, [position('hr-business-partner', 'HR Business Partners', 24)])]),
          position('director-talent-acquisition', 'Director Talent Acquisition', 1, [position('recruitment-manager', 'Recruitment Managers', 6, [position('recruiter', 'Recruiters', 32)])]),
          position('director-people-operations', 'Director People Operations', 1, [position('hr-operations-manager', 'HR Operations Managers', 5, [position('hr-operations-specialist', 'HR Operations Specialists', 28)])]),
          position('director-learning-development', 'Director Learning & Development', 1, [position('learning-development-manager', 'L&D Managers', 4, [position('learning-development-specialist', 'L&D Specialists', 21)])]),
          position('director-total-rewards', 'Director Total Rewards', 1, [position('compensation-benefits-manager', 'Compensation & Benefits Managers', 4, [position('total-rewards-specialist', 'Compensation & Benefits Specialists', 18)])]),
        ]),
        position('director-workplace-administration', 'Director Workplace & Administration', 1, [position('workplace-manager', 'Workplace Managers', 8, [position('workplace-operations-staff', 'Workplace Operations Staff', 96)])]),
      ]),
      position('chief-legal-compliance', 'Chief Legal & Compliance Officer', 1, [
        position('general-counsel', 'General Counsel', 1, [position('legal-director', 'Legal Directors', 3, [position('legal-manager', 'Legal Managers', 7, [position('legal-counsel', 'Legal Counsel', 31)])])]),
        position('chief-compliance-officer', 'Chief Compliance Officer', 1, [position('compliance-manager', 'Compliance Managers', 5, [position('compliance-specialist', 'Compliance Specialists', 28)])]),
        position('director-privacy-data-protection', 'Director Privacy & Data Protection', 1, [position('privacy-manager', 'Privacy Managers', 3, [position('privacy-specialist', 'Privacy Specialists', 17)])]),
      ]),
      position('cro', 'Chief Risk Officer (CRO)', 1, [
        position('director-enterprise-risk', 'Director Enterprise Risk', 1, [position('risk-manager', 'Risk Managers', 5, [position('risk-analyst', 'Risk Analysts', 24)])]),
        position('director-internal-audit', 'Director Internal Audit', 1, [position('audit-manager', 'Audit Managers', 4, [position('internal-auditor', 'Internal Auditors', 21)])]),
        position('director-business-continuity', 'Director Business Continuity', 1, [position('continuity-manager', 'Continuity Managers', 3, [position('continuity-specialist', 'Continuity Specialists', 16)])]),
      ]),
    ]),
  ]),
]

const city = (id: string, name: string, siteCount: number, teamCount: number, staffCount: number) => position(`${id}-area-manager`, `Area Manager — ${name}`, 1, [
  position(`${id}-city-ops`, `City Operations Lead — ${name}`, 2, [position(`${id}-site-manager`, `Site Managers — ${name}`, siteCount, [position(`${id}-local-team`, `Local Operations Teams — ${name}`, teamCount, [position(`${id}-field-staff`, `Local Operations Staff — ${name}`, staffCount)])])]),
])

export const areaOrganization: OrganizationPositionSeed[] = [
  position('national-operations', 'National Operations', 1, [
    position('regional-operations', 'Regional Operations', 3, [
      position('western-region', 'Western Region', 1, [city('medan', 'Medan', 5, 18, 132), city('jakarta', 'Jakarta', 12, 46, 420), city('bandung', 'Bandung', 6, 22, 164)]),
      position('central-region', 'Central Region', 1, [city('yogyakarta', 'Yogyakarta', 4, 15, 108), city('surabaya', 'Surabaya', 8, 29, 216), city('denpasar', 'Denpasar', 4, 13, 94)]),
      position('eastern-region', 'Eastern Region', 1, [city('makassar', 'Makassar', 5, 17, 126)]),
    ]),
  ]),
]

// Project assignments are separate from an employee's primary company role.
// These sample project teams have no employee counts because no project roster is sourced here.
export const projectOrganization: OrganizationPositionSeed[] = [
  { ...position('project-marketplace-revamp', 'Project Lead', 0, [
    position('project-marketplace-product', 'Product Manager', 0, [position('project-marketplace-business-analysis', 'Business Analyst', 0)]),
    position('project-marketplace-engineering', 'Engineering Lead', 0, [position('project-marketplace-implementation', 'Implementation Specialist', 0)]),
  ]), areaOrUnit: 'Project: Marketplace Revamp' },
  { ...position('project-hris-implementation', 'Project Lead', 0, [
    position('project-hris-business-analysis', 'Business Analyst', 0),
    position('project-hris-implementation-team', 'Implementation Specialist', 0),
  ]), areaOrUnit: 'Project: HRIS Implementation' },
]

export const findOrganizationPosition = (nodes: OrganizationPosition[], id: string): OrganizationPosition | undefined => {
  for (const node of nodes) {
    if (node.id === id) return node
    const found = findOrganizationPosition(node.children, id)
    if (found) return found
  }
  return undefined
}

export const flattenOrganization = <T extends { children: T[] }>(nodes: T[], depth = 0): { node: T; depth: number }[] => nodes.flatMap((node) => [{ node, depth }, ...flattenOrganization(node.children, depth + 1)])
