import { describe, it, expect } from "vitest";
import {
  dossierNumber,
  makeCalendar,
  timeComment,
  validateResponse,
  type Invitation,
} from "./invitation-rules";
const options = ["Balade + soirée film", "Invitation au resto (Leti)", "Glace"];
describe("Recipient playful details", () => {
  it("uses the exact morning reaction before noon", () => {
    expect(timeComment("11:59")).toBe("T’es matinale comme ça ? Respect.");
  });
  it("uses the exact afternoon reaction from noon through 17:59", () => {
    expect(timeComment("12:00")).toBe("Créneau propre, on est calés.");
    expect(timeComment("17:59")).toBe("Créneau propre, on est calés.");
  });
  it("uses the exact evening reaction from 18:00", () => {
    expect(timeComment("18:00")).toBe("Mode nocturne activé, j’ai noté.");
    expect(timeComment("23:59")).toBe("Mode nocturne activé, j’ai noté.");
  });
  it("derives a short, stable dossier number from the invitation", () => {
    const id = "a1b2c3d4-0000-4000-8000-000000000000";
    expect(dossierNumber(id)).toBe("A1B2C3");
    expect(dossierNumber(id)).toBe(dossierNumber(id));
  });
});
describe("Invitation response rules", () => {
  it("rejects past dates", () => {
    expect(validateResponse("Glace", "2026-12-09", "18:00", options, "2026-12-10")).not.toBeNull();
  });
  it("allows today and a freely chosen time", () => {
    expect(validateResponse("Glace", "2026-12-10", "23:15", options, "2026-12-10")).toBeNull();
  });
  it("rejects an activity outside the three options", () => {
    expect(validateResponse("Autre", "2026-12-11", "18:00", options, "2026-12-10")).not.toBeNull();
  });
  it("requires a time", () => {
    expect(validateResponse("Glace", "2026-12-11", "", options, "2026-12-10")).not.toBeNull();
  });
  it("exports a calendar event lasting exactly two hours", () => {
    const invitation: Invitation = {
      id: "test-id",
      slug: "test-slug",
      guest_name: "Test",
      sender_name: "Test",
      custom_message: null,
      option_1_title: options[0] || "",
      option_1_icon: "🎬✨",
      option_2_title: options[1] || "",
      option_2_icon: "🍷🕯️",
      option_3_title: "Glace",
      option_3_icon: "🍦🌸",
      status: "accepted",
      selected_option: "Glace",
      selected_date: "2026-12-11",
      selected_time: "18:00",
      guest_note: "Un détail, une note; test",
      created_at: "2026-12-10T00:00:00Z",
      responded_at: null,
    };
    const content = makeCalendar(invitation, new Date("2026-12-10T00:00:00Z"));
    const start = content.match(/DTSTART:(\d{8}T\d{6}Z)/)?.[1];
    const end = content.match(/DTEND:(\d{8}T\d{6}Z)/)?.[1];
    function parse(value: string | undefined) {
      if (!value) throw new Error("Missing date");
      return new Date(
        value.replace(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/, "$1-$2-$3T$4:$5:$6Z"),
      ).getTime();
    }
    expect(parse(end) - parse(start)).toBe(7200000);
    expect(content).toContain("BEGIN:VCALENDAR\r\nVERSION:2.0");
    expect(content).toContain("Un détail\\, une note\\; test");
  });
});
