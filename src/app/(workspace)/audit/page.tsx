"use client";

import React from "react";
import { Lock, ShieldCheck, Users } from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { ROLE_LABELS } from "@/lib/auth/rbac";
import { formatDate } from "@/lib/utils";

export default function AuditPage() {
  const { snapshot, session, loading, error, refresh } = useWorkspace();

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot || !session) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142A36]">
          Security, Access Control &amp; Audit Trail
        </h1>
        <p className="mt-1 text-xs text-[#546974]">
          Multi-tenant organization isolation, role-based authorization, and immutable operational event logging.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#123C32]" />
                Organization Members &amp; Roles
              </CardTitle>
              <CardDescription>
                Active memberships scoped to {session.organizationName}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EDF2EE] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#5E7682]">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EF]">
                {snapshot.members.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#142A36]">
                        {m.profile?.full_name ?? "Organization Member"}
                      </div>
                      <div className="text-[11px] text-[#546974]">{m.profile?.email ?? ""}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="neutral">{ROLE_LABELS[m.role]}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusToTone(m.status === "active" ? "verified" : "pending")}>
                        {m.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#4E9B70]" />
                Enforced Security Architecture
              </CardTitle>
              <CardDescription>Server-side authorization and database protection layers</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-[#455A64]">
            <div className="rounded-lg border border-[#E9EEEA] bg-[#F7F9F7] p-3">
              <strong className="text-[#142A36]">PostgreSQL Row Level Security (RLS):</strong> All 20
              tables enforce <code>organization_id</code> membership checks via{" "}
              <code>auth_is_org_member()</code> and <code>auth_has_org_role()</code>.
            </div>
            <div className="rounded-lg border border-[#E9EEEA] bg-[#F7F9F7] p-3">
              <strong className="text-[#142A36]">Farmer PII Protection:</strong> Investor roles are
              blocked from querying raw farmer personal records and internal ID documents.
            </div>
            <div className="rounded-lg border border-[#E9EEEA] bg-[#F7F9F7] p-3">
              <strong className="text-[#142A36]">Restricted QR Provenance:</strong> Public{" "}
              <code>/verify/[token]</code> pages read only sanitized batch and cooperative summary
              data via <code>get_public_batch_verification()</code>.
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#123C32]" />
              Immutable Audit Log ({snapshot.auditLogs.length})
            </CardTitle>
            <CardDescription>Recorded create, update, review, and assessment events</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {snapshot.auditLogs.length === 0 ? (
            <div className="p-6 text-xs text-[#546974]">
              Audit log entries are restricted for your current role or no events have occurred yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EDF2EE] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#5E7682]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Timestamp</th>
                    <th className="px-4 py-3 font-medium">Actor &amp; Role</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EF]">
                  {snapshot.auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F7F9F7]">
                      <td className="px-4 py-3 whitespace-nowrap text-[#546974]">
                        {formatDate(log.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#142A36]">{log.actor_email ?? "System"}</div>
                        <div className="text-[11px] text-[#546974]">{log.actor_role ?? "—"}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#123C32]">
                        {log.action}
                      </td>
                      <td className="px-4 py-3 text-[#142A36]">{log.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
