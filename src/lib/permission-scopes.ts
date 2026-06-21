// Dynamic permission scopes, granted per role via the role_permissions table
// and layered on top of the static role tiers in roles.ts.

export const PERMISSION_SCOPES = [
  "applications.review", // act on application submissions (review workflow)
  "applications.manage", // create/edit application types
  "rosters.manage", // create/edit rosters
  "users.manage", // ban/unban, set webmaster, etc.
  "errors.view", // view the error log
  "permissions.manage", // grant/revoke role permissions
  "analytics.view", // view the analytics dashboard
  "webhooks.manage", // create/edit Discord webhooks
  "settings.manage", // edit site settings + maintenance mode
  "court.review", // review appeals, seal cases, grant expungement
  "court.manage", // manually import court records
] as const;

export type PermissionScope = (typeof PERMISSION_SCOPES)[number];

export const PERMISSION_SCOPE_LABELS: Record<PermissionScope, string> = {
  "applications.review": "Review applications",
  "applications.manage": "Manage application types",
  "rosters.manage": "Manage rosters",
  "users.manage": "Manage users",
  "errors.view": "View error logs",
  "permissions.manage": "Manage permissions",
  "analytics.view": "View analytics",
  "webhooks.manage": "Manage webhooks",
  "settings.manage": "Manage site settings",
  "court.review": "Review court appeals",
  "court.manage": "Manage court records",
};

// Scopes grouped into collapsible sections for the permission matrix UI.
export type PermissionCategory = {
  label: string;
  scopes: PermissionScope[];
};

export const PERMISSION_CATEGORIES: PermissionCategory[] = [
  {
    label: "Applications",
    scopes: ["applications.review", "applications.manage"],
  },
  {
    label: "Community",
    scopes: ["rosters.manage", "users.manage"],
  },
  {
    label: "Court",
    scopes: ["court.review", "court.manage"],
  },
  {
    label: "System",
    scopes: [
      "analytics.view",
      "errors.view",
      "webhooks.manage",
      "settings.manage",
      "permissions.manage",
    ],
  },
];
