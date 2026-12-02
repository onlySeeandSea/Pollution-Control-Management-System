import type { Role } from "@/lib/types";

export type Permission = "view" | "create" | "edit" | "delete" | "upload" | "report" | "manage_users" | "manage_settings";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  pco: "Pollution Control Officer",
  personnel: "Authorized Personnel",
  viewer: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: "Full access, including users, settings and demonstration data.",
  pco: "Manages records, uploads evidence, deletes records and generates reports.",
  personnel: "Creates and edits records and uploads evidence; cannot delete.",
  viewer: "Read-only access; can view and generate reports.",
};

const MATRIX: Record<Role, Permission[]> = {
  admin: ["view", "create", "edit", "delete", "upload", "report", "manage_users", "manage_settings"],
  pco: ["view", "create", "edit", "delete", "upload", "report"],
  personnel: ["view", "create", "edit", "upload", "report"],
  viewer: ["view", "report"],
};

export function can(role: Role | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return MATRIX[role].includes(permission);
}

export const ALL_PERMISSIONS: Permission[] = ["view", "create", "edit", "delete", "upload", "report", "manage_users", "manage_settings"];

export function permissionsFor(role: Role): Permission[] {
  return MATRIX[role];
}

/** Demonstration Mode accounts (no password; local only). */
export const DEMO_ACCOUNTS: { id: string; email: string; fullName: string; role: Role; designation: string; campus: string }[] = [
  { id: "demo-admin", email: "admin@demo.local", fullName: "Demo Administrator", role: "admin", designation: "System Administrator (sample account)", campus: "University (WMPC)" },
  { id: "demo-pco", email: "pco@demo.local", fullName: "Demo Pollution Control Officer", role: "pco", designation: "Campus Pollution Control Officer (sample account)", campus: "Lingayen Campus" },
  { id: "demo-personnel", email: "staff@demo.local", fullName: "Demo Authorized Personnel", role: "personnel", designation: "WMPC Staff (sample account)", campus: "University (WMPC)" },
  { id: "demo-viewer", email: "viewer@demo.local", fullName: "Demo Viewer", role: "viewer", designation: "Viewer (sample account)", campus: "University (WMPC)" },
];
