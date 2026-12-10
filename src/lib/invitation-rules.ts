export type Invitation = {
  id: string;
  slug: string;
  guest_name: string;
  sender_name: string;
  custom_message: string | null;
  option_1_title: string;
  option_1_icon: string;
  option_2_title: string;
  option_2_icon: string;
  option_3_title: string;
  option_3_icon: string;
  status: string;
  selected_option: string | null;
  selected_date: string | null;
  selected_time: string | null;
  guest_note: string | null;
  created_at: string;
  responded_at: string | null;
};
export function todayLocal(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function validateResponse(
  option: string,
  date: string,
  time: string,
  options: string[],
  today = todayLocal(),
) {
  if (!options.includes(option)) return "Choisis ton programme.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today)
    return "Choisis une date à partir d’aujourd’hui.";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return "Choisis une heure.";
  return null;
}
function escapeICS(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}
function stamp(date: Date) {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}
export function makeCalendar(invitation: Invitation, now = new Date()) {
  const { selected_date, selected_time, selected_option } = invitation;
  if (!selected_date || !selected_time || !selected_option)
    throw new Error("Le rendez-vous est incomplet.");
  const start = new Date(`${selected_date}T${selected_time}`);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//A toi//Invitation//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${invitation.id}@a-toi.local`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escapeICS(selected_option)}`,
    `DESCRIPTION:${escapeICS(`Avec ${invitation.sender_name}. ${invitation.guest_note || ""}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return (
    lines
      .map((line) => {
        let result = "";
        let size = 0;
        for (const char of line) {
          const bytes = new TextEncoder().encode(char).length;
          if (size + bytes > 75) {
            result += "\r\n ";
            size = 1;
          }
          result += char;
          size += bytes;
        }
        return result;
      })
      .join("\r\n") + "\r\n"
  );
}
export function timeComment(time: string) {
  const match = time.match(/^([01]\d|2[0-3]):[0-5]\d$/);
  if (!match) return "";
  const hour = Number(time.slice(0, 2));
  if (hour < 12) return "T’es matinale comme ça ? Respect.";
  if (hour >= 18) return "Mode nocturne activé, j’ai noté.";
  return "Créneau propre, on est calés.";
}
export function dossierNumber(invitationId: string) {
  const value = invitationId.replace(/[^a-z0-9]/gi, "").toUpperCase();
  return value.slice(0, 6).padEnd(6, "0");
}
export function activityOptions(i: Invitation) {
  return [
    { title: i.option_1_title, icon: i.option_1_icon },
    { title: i.option_2_title, icon: i.option_2_icon },
    { title: i.option_3_title, icon: i.option_3_icon },
  ];
}
export function dateLabel(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
