import { beforeAll, afterAll, describe, it, expect } from "vitest";
const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
const adminKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
const available = Boolean(url && key && adminKey);
describe.skipIf(!available)("Invitation database security", () => {
  let slug = "";
  let id = "";
  async function request(path: string, method = "GET", body?: object, privileged = false) {
    if (!url || !key || !adminKey) throw new Error("Database test configuration is missing");
    const headers: Record<string, string> = {
      apikey: privileged ? adminKey : key,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    };
    if (privileged && !adminKey.startsWith("sb_")) headers["Authorization"] = `Bearer ${adminKey}`;
    return fetch(`${url}/rest/v1/${path}`, {
      method,
      headers,
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  }
  beforeAll(async () => {
    const r = await request(
      "invitations",
      "POST",
      { guest_name: "Security verification", sender_name: "Test" },
      true,
    );
    if (!r.ok) throw new Error("Unable to create security fixture");
    const rows = (await r.json()) as { id: string; slug: string }[];
    const row = rows[0];
    if (!row) throw new Error("Missing fixture");
    id = row.id;
    slug = row.slug;
  });
  afterAll(async () => {
    if (id) await request(`invitations?id=eq.${id}`, "DELETE", undefined, true);
  });
  it("never exposes invitations through anonymous table listing", async () => {
    const r = await request("invitations?select=id");
    if (r.ok) expect(await r.json()).toEqual([]);
    else expect([401, 403]).toContain(r.status);
  });
  it("reads only the invitation matching the private slug", async () => {
    const missing = await request("rpc/get_invitation_by_slug", "POST", { p_slug: "missing-link" });
    expect(await missing.json()).toEqual([]);
    const r = await request("rpc/get_invitation_by_slug", "POST", { p_slug: slug });
    const rows = (await r.json()) as { id: string }[];
    expect(rows.map((row) => row.id)).toEqual([id]);
  });
  it("rejects dates in the past in the database", async () => {
    const r = await request("rpc/respond_to_invitation", "POST", {
      p_slug: slug,
      p_option: "Glace",
      p_date: "2000-01-01",
      p_time: "18:00",
    });
    expect(r.ok).toBe(false);
  });
  it("rejects an activity outside the configured three in the database", async () => {
    const r = await request("rpc/respond_to_invitation", "POST", {
      p_slug: slug,
      p_option: "Autre activité",
      p_date: "2099-01-01",
      p_time: "18:00",
    });
    expect(r.ok).toBe(false);
  });
  it("does not allow anonymous changes to sender details", async () => {
    await request(`invitations?slug=eq.${slug}`, "PATCH", { sender_name: "Changed" });
    const r = await request("rpc/get_invitation_by_slug", "POST", { p_slug: slug });
    const rows = (await r.json()) as { sender_name: string }[];
    expect(rows[0]?.sender_name).toBe("Test");
  });
  it("accepts the response once without permitting overwrite", async () => {
    const body = {
      p_slug: slug,
      p_option: "Glace",
      p_date: "2099-01-01",
      p_time: "18:00",
      p_note: "Verification",
    };
    const first = await request("rpc/respond_to_invitation", "POST", body);
    expect(first.ok).toBe(true);
    const rows = (await first.json()) as { status: string; selected_option: string }[];
    expect(rows[0]?.status).toBe("accepted");
    expect(rows[0]?.selected_option).toBe("Glace");
    const second = await request("rpc/respond_to_invitation", "POST", body);
    expect(second.ok).toBe(false);
  });
});
