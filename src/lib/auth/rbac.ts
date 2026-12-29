import type { UserRole } from "@/types/domain";

export type PermissionAction =
  | "view_dashboard"
  | "view_farmers"
  | "view_farmer_pii"
  | "write_farmers"
  | "delete_farmers"
  | "view_cooperatives"
  | "write_cooperatives"
  | "delete_cooperatives"
  | "view_farms"
  | "write_farms"
  | "write_boundaries"
  | "view_crops"
  | "write_crops"
  | "view_production"
  | "write_production"
  | "view_traceability"
  | "write_traceability"
  | "view_field_ops"
  | "write_field_ops"
  | "view_documents"
  | "upload_documents"
  | "review_documents"
  | "delete_documents"
  | "view_investor_intelligence"
  | "manage_opportunities"
  | "view_due_diligence"
  | "run_due_diligence"
  | "export_reports"
  | "manage_organization"
  | "view_audit_logs";

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<PermissionAction>> = {
  super_admin: new Set<PermissionAction>([
    "view_dashboard",
    "view_farmers",
    "view_farmer_pii",
    "write_farmers",
    "delete_farmers",
    "view_cooperatives",
    "write_cooperatives",
    "delete_cooperatives",
    "view_farms",
    "write_farms",
    "write_boundaries",
    "view_crops",
    "write_crops",
    "view_production",
    "write_production",
    "view_traceability",
    "write_traceability",
    "view_field_ops",
    "write_field_ops",
    "view_documents",
    "upload_documents",
    "review_documents",
    "delete_documents",
    "view_investor_intelligence",
    "manage_opportunities",
    "view_due_diligence",
    "run_due_diligence",
    "export_reports",
    "manage_organization",
    "view_audit_logs",
  ]),
  org_admin: new Set<PermissionAction>([
    "view_dashboard",
    "view_farmers",
    "view_farmer_pii",
    "write_farmers",
    "delete_farmers",
    "view_cooperatives",
    "write_cooperatives",
    "delete_cooperatives",
    "view_farms",
    "write_farms",
    "write_boundaries",
    "view_crops",
    "write_crops",
    "view_production",
    "write_production",
    "view_traceability",
    "write_traceability",
    "view_field_ops",
    "write_field_ops",
    "view_documents",
    "upload_documents",
    "review_documents",
    "delete_documents",
    "view_investor_intelligence",
    "manage_opportunities",
    "view_due_diligence",
    "run_due_diligence",
    "export_reports",
    "manage_organization",
    "view_audit_logs",
  ]),
  operations_manager: new Set<PermissionAction>([
    "view_dashboard",
    "view_farmers",
    "view_farmer_pii",
    "write_farmers",
    "delete_farmers",
    "view_cooperatives",
    "write_cooperatives",
    "delete_cooperatives",
    "view_farms",
    "write_farms",
    "write_boundaries",
    "view_crops",
    "write_crops",
    "view_production",
    "write_production",
    "view_traceability",
    "write_traceability",
    "view_field_ops",
    "write_field_ops",
    "view_documents",
    "upload_documents",
    "review_documents",
    "view_investor_intelligence",
    "manage_opportunities",
    "view_due_diligence",
    "run_due_diligence",
    "export_reports",
    "view_audit_logs",
  ]),
  field_officer: new Set<PermissionAction>([
    "view_dashboard",
    "view_farmers",
    "view_farmer_pii",
    "write_farmers",
    "view_cooperatives",
    "view_farms",
    "write_farms",
    "write_boundaries",
    "view_crops",
    "write_crops",
    "view_production",
    "write_production",
    "view_traceability",
    "write_traceability",
    "view_field_ops",
    "write_field_ops",
    "view_documents",
    "upload_documents",
    "export_reports",
  ]),
  cooperative_manager: new Set<PermissionAction>([
    "view_dashboard",
    "view_farmers",
    "view_farmer_pii",
    "write_farmers",
    "view_cooperatives",
    "write_cooperatives",
    "view_farms",
    "write_farms",
    "write_boundaries",
    "view_crops",
    "write_crops",
    "view_production",
    "write_production",
    "view_traceability",
    "write_traceability",
    "view_field_ops",
    "write_field_ops",
    "view_documents",
    "upload_documents",
    "view_due_diligence",
    "export_reports",
  ]),
  investor: new Set<PermissionAction>([
    "view_dashboard",
    "view_cooperatives",
    "view_farms",
    "view_crops",
    "view_production",
    "view_traceability",
    "view_documents",
    "view_investor_intelligence",
    "view_due_diligence",
    "export_reports",
  ]),
  read_only_analyst: new Set<PermissionAction>([
    "view_dashboard",
    "view_farmers",
    "view_cooperatives",
    "view_farms",
    "view_crops",
    "view_production",
    "view_traceability",
    "view_field_ops",
    "view_documents",
    "view_investor_intelligence",
    "view_due_diligence",
    "export_reports",
    "view_audit_logs",
  ]),
};

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Super Administrator",
  org_admin: "Organization Administrator",
  operations_manager: "Operations Manager",
  field_officer: "Field Officer",
  cooperative_manager: "Cooperative Manager",
  investor: "Investor",
  read_only_analyst: "Read-Only Analyst",
};

export function hasPermission(role: UserRole, action: PermissionAction): boolean {
  return ROLE_PERMISSIONS[role]?.has(action) ?? false;
}

export function assertPermission(role: UserRole, action: PermissionAction): void {
  if (!hasPermission(role, action)) {
    throw new Error(`Forbidden: role "${role}" lacks permission "${action}".`);
  }
}

export function canViewInvestorOnlyDocuments(role: UserRole): boolean {
  return role === "investor";
}

export function maskPhone(phone: string | null): string | null {
  if (!phone) return null;
  if (phone.length <= 4) return "****";
  return `${phone.slice(0, 4)}****${phone.slice(-2)}`;
}
