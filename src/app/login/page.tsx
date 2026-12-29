"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Lock, Shield, UserCheck } from "lucide-react";
import { AgriTraceLogo } from "@/components/brand/agritrace-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast-provider";
import { useWorkspace } from "@/components/providers/workspace-context";
import { ROLE_LABELS } from "@/lib/auth/rbac";
import type { UserRole } from "@/types/domain";

interface PersonaOption {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  organizationId: string;
  description: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { notify } = useToast();
  const { refresh } = useWorkspace();
  const [mode, setMode] = useState<"supabase" | "local_sandbox">("local_sandbox");
  const [personas, setPersonas] = useState<PersonaOption[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/login")
      .then((res) => res.json())
      .then((data) => {
        setMode(data.mode);
        setPersonas(data.personas ?? []);
      })
      .catch(() => {
        setMode("local_sandbox");
      });
  }, []);

  const handlePersonaLogin = async (persona: PersonaOption) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personaUserId: persona.userId }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Sign in failed.");
      await refresh();
      notify({
        kind: "success",
        title: `Signed in as ${persona.fullName}`,
        description: `Active role: ${ROLE_LABELS[persona.role]}`,
      });
      router.push("/dashboard");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? {
            full_name: fullName,
            email,
            password: password || undefined,
            organization_name: orgName || undefined,
          }
        : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Request failed.");
      await refresh();
      notify({
        kind: "success",
        title: isRegister ? "Workspace account created" : "Signed in successfully",
      });
      router.push("/dashboard");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9F7] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <Link href="/">
            <AgriTraceLogo />
          </Link>
          <Badge tone="neutral">
            <Lock className="h-3 w-3" />
            {mode === "supabase" ? "Supabase Auth + RLS" : "Local Sandbox Mode"}
          </Badge>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>
                    {isRegister ? "Create Workspace Account" : "Sign In to AgriTrace"}
                  </CardTitle>
                  <CardDescription>
                    {mode === "supabase"
                      ? "Authenticate with your Supabase organization credentials."
                      : "Sign in with an existing sandbox email or create a new tenant organization."}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleFormSubmit} className="space-y-4">
                  {isRegister && (
                    <>
                      <div>
                        <FieldLabel required>Full Name</FieldLabel>
                        <Input
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Grace Wanjiku"
                          required
                        />
                      </div>
                      <div>
                        <FieldLabel>Organization Name (creates isolated tenant)</FieldLabel>
                        <Input
                          value={orgName}
                          onChange={(e) => setOrgName(e.target.value)}
                          placeholder="e.g. Rift Valley Coffee Union"
                        />
                      </div>
                    </>
                  )}
                  <div>
                    <FieldLabel required>Email Address</FieldLabel>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="operations@agritrace-demo.org"
                      required
                    />
                  </div>
                  {(mode === "supabase" || isRegister) && (
                    <div>
                      <FieldLabel required={mode === "supabase"}>Password</FieldLabel>
                      <Input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        required={mode === "supabase"}
                      />
                    </div>
                  )}

                  {errorMsg && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                      {errorMsg}
                    </div>
                  )}

                  <Button type="submit" className="w-full" disabled={submitting}>
                    <KeyRound className="h-4 w-4" />
                    {submitting
                      ? "Authenticating..."
                      : isRegister
                        ? "Create Account & Enter"
                        : "Sign In"}
                  </Button>
                </form>

                <div className="mt-4 border-t border-[#E9EEEA] pt-4 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister((v) => !v);
                      setErrorMsg(null);
                    }}
                    className="text-xs font-medium text-[#123C32] hover:underline cursor-pointer"
                  >
                    {isRegister
                      ? "Already have an account? Sign in"
                      : "Need an isolated organization? Register a new tenant"}
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-7">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-[#4E9B70]" />
                    Role-Based Access Personas (Synthetic Demonstration)
                  </CardTitle>
                  <CardDescription>
                    Evaluate RBAC enforcement, investor PII masking, field workflows, and due diligence.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {mode === "supabase" ? (
                  <p className="text-xs text-[#546974]">
                    Supabase authentication is active. Sign in using your registered Supabase user
                    credentials on the left.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {personas.map((persona) => (
                      <button
                        key={persona.userId}
                        type="button"
                        disabled={submitting}
                        onClick={() => handlePersonaLogin(persona)}
                        className="group flex flex-col justify-between rounded-xl border border-[#DCE4DE] bg-[#F7F9F7] p-3.5 text-left transition-all hover:border-[#4E9B70] hover:bg-white cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#142A36]">
                              {persona.fullName}
                            </span>
                            <UserCheck className="h-3.5 w-3.5 text-[#4E9B70] opacity-75 group-hover:opacity-100" />
                          </div>
                          <div className="mt-1">
                            <Badge tone="verified">{ROLE_LABELS[persona.role]}</Badge>
                          </div>
                          <p className="mt-2 text-[11px] leading-relaxed text-[#546974]">
                            {persona.description}
                          </p>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-[#123C32]">
                          <span className="truncate">{persona.email}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
