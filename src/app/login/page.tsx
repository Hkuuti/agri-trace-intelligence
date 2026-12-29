"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Shield,
  UserCheck,
} from "lucide-react";
import { AgriTraceLogo } from "@/components/brand/agritrace-logo";
import { Terrain3DShowcase } from "@/components/visuals/terrain-3d-showcase";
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
    <div className="min-h-screen bg-[#F7F9F7] lg:grid lg:grid-cols-12">
      {/* Left Executive Brand Panel */}
      <div className="bg-forest-banner relative flex flex-col justify-between p-8 text-[#F7F9F7] lg:col-span-4 lg:p-10">
        <div>
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#A9C9BD] hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to overview
          </Link>
          <div className="mt-8">
            <AgriTraceLogo darkSurface />
          </div>
          <h1 className="mt-8 font-display text-2xl font-semibold leading-snug text-white">
            Role-Governed Agricultural &amp; Geospatial Operations
          </h1>
          <p className="mt-3 text-xs leading-relaxed text-[#C4D6CE]">
            Access multi-tenant cooperative registries, GeoJSON farm boundary tools, batch QR
            traceability, and 8-dimension institutional due diligence.
          </p>

          <div className="mt-8">
            <Terrain3DShowcase compact />
          </div>

          <div className="mt-6 space-y-2.5 text-xs text-[#D4E3DD]">
            {[
              "PostgreSQL Row Level Security & HMAC Session Integrity",
              "Automatic Farmer PII Masking for Investor Accounts",
              "Synthetic Kenya & Rwanda Cohorts + Empty-State Mode",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7ED0A0]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 rounded-xl border border-white/10 bg-black/20 p-4 text-[11px] text-[#B3CEC3]">
          <div className="flex items-center gap-1.5 font-semibold text-white">
            <Lock className="h-3.5 w-3.5 text-[#7ED0A0]" />
            {mode === "supabase" ? "Supabase Auth + RLS Active" : "Local Persistent Sandbox Active"}
          </div>
          <p className="mt-1 leading-relaxed">
            All demonstration records are strictly synthetic and independent of any real farmer network.
          </p>
        </div>
      </div>

      {/* Right Authentication & Persona Workspace */}
      <div className="px-4 py-10 sm:px-8 lg:col-span-8 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#142A36]">
                Workspace Access
              </h2>
              <p className="text-xs text-[#546974]">
                Authenticate with credentials or evaluate RBAC permissions using a demonstration persona.
              </p>
            </div>
            <Badge tone="verified">
              {mode === "supabase" ? "Supabase Auth" : "Local Sandbox"}
            </Badge>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>
                      {isRegister ? "Create Tenant Account" : "Sign In with Email"}
                    </CardTitle>
                    <CardDescription>
                      {mode === "supabase"
                        ? "Enter your Supabase organization credentials."
                        : "Use a sandbox email or register a new isolated tenant."}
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
                          <FieldLabel>Organization Name (Isolated Tenant)</FieldLabel>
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
                      <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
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

                  <div className="mt-4 border-t border-[#EDF2EE] pt-4 text-center">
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
                        : "Need an isolated tenant? Register new organization"}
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
                      Role-Based Access Personas
                    </CardTitle>
                    <CardDescription>
                      1-click login to inspect permissions, PII masking, and due diligence controls.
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
                          className="surface-card-interactive group flex flex-col justify-between rounded-xl border border-[#DCE4DE] bg-[#FAFBF9] p-3.5 text-left hover:bg-white cursor-pointer"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#142A36]">
                                {persona.fullName}
                              </span>
                              <UserCheck className="h-3.5 w-3.5 text-[#4E9B70] opacity-75 group-hover:opacity-100" />
                            </div>
                            <div className="mt-1.5">
                              <Badge tone="verified">{ROLE_LABELS[persona.role]}</Badge>
                            </div>
                            <p className="mt-2 text-[11px] leading-relaxed text-[#546974]">
                              {persona.description}
                            </p>
                          </div>
                          <div className="mt-3 flex items-center justify-between border-t border-[#EDF2EE] pt-2 text-[11px] font-medium text-[#123C32]">
                            <span className="truncate font-mono text-[10px]">
                              {persona.email}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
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
    </div>
  );
}
