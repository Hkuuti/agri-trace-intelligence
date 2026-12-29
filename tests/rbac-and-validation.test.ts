import { describe, expect, it } from "vitest";
import { assertPermission, hasPermission, maskPhone } from "@/lib/auth/rbac";
import {
  createLocalSessionToken,
  verifyLocalSessionToken,
} from "@/lib/auth/session";
import {
  cooperativeInputSchema,
  farmerInputSchema,
  productionInputSchema,
} from "@/lib/validation/schemas";
import { DEMO_ORG_ID, DEMO_USERS } from "@/lib/data/synthetic-seed";

describe("RBAC Authorization Matrix", () => {
  it("prevents investor from reading farmer PII or writing operational data", () => {
    expect(hasPermission("investor", "view_investor_intelligence")).toBe(true);
    expect(hasPermission("investor", "view_due_diligence")).toBe(true);
    expect(hasPermission("investor", "view_farmers")).toBe(false);
    expect(hasPermission("investor", "view_farmer_pii")).toBe(false);
    expect(hasPermission("investor", "write_farmers")).toBe(false);
    expect(() => assertPermission("investor", "write_cooperatives")).toThrow(
      /Forbidden/
    );
  });

  it("allows field officer to register farmers and boundaries but not delete or review docs", () => {
    expect(hasPermission("field_officer", "write_farmers")).toBe(true);
    expect(hasPermission("field_officer", "write_boundaries")).toBe(true);
    expect(hasPermission("field_officer", "upload_documents")).toBe(true);
    expect(hasPermission("field_officer", "delete_farmers")).toBe(false);
    expect(hasPermission("field_officer", "review_documents")).toBe(false);
  });

  it("restricts read_only_analyst strictly to read and export permissions", () => {
    expect(hasPermission("read_only_analyst", "view_dashboard")).toBe(true);
    expect(hasPermission("read_only_analyst", "export_reports")).toBe(true);
    expect(hasPermission("read_only_analyst", "write_production")).toBe(false);
    expect(hasPermission("read_only_analyst", "run_due_diligence")).toBe(false);
  });

  it("masks phone numbers cleanly", () => {
    expect(maskPhone("+254711000101")).toBe("+254****01");
    expect(maskPhone(null)).toBeNull();
  });
});

describe("Session Token Integrity", () => {
  it("creates and verifies HMAC-signed session tokens and rejects tampered tokens", () => {
    const token = createLocalSessionToken(DEMO_USERS.opsManager, DEMO_ORG_ID);
    const verified = verifyLocalSessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe(DEMO_USERS.opsManager);
    expect(verified?.organizationId).toBe(DEMO_ORG_ID);

    const tampered = `${token.slice(0, -3)}xyz`;
    expect(verifyLocalSessionToken(tampered)).toBeNull();
  });
});

describe("Zod Domain Validation", () => {
  it("rejects negative production quantities and invalid latitude/longitude", () => {
    expect(() =>
      productionInputSchema.parse({
        farmer_id: DEMO_USERS.fieldOfficer,
        farm_id: DEMO_USERS.fieldOfficer,
        crop_type: "Coffee",
        season: "2026 Main",
        harvest_date: "2026-10-20",
        quantity: -10,
        unit: "kg",
      })
    ).toThrow();

    expect(() =>
      cooperativeInputSchema.parse({
        name: "Valid Coop",
        registration_number: "REG-001",
        country_id: DEMO_ORG_ID,
        district: "Nyeri",
        primary_commodity: "Coffee",
        latitude: 145,
      })
    ).toThrow();
  });

  it("validates well-formed farmer records", () => {
    const parsed = farmerInputSchema.parse({
      farmer_code: "TEST-001",
      full_name: "Test Farmer",
      country_id: DEMO_ORG_ID,
      district: "Huye",
      village: "Maraba",
      farm_size_ha: 1.5,
      primary_crop: "Coffee",
      registration_date: "2026-11-01",
    });
    expect(parsed.farmer_code).toBe("TEST-001");
  });
});
