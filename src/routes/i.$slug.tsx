import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState, useRef, type CSSProperties, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  CalendarPlus,
  Camera,
  Check,
  LockKeyhole,
  ArrowUpRight,
  Stamp,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  activityOptions,
  dateLabel,
  dossierNumber,
  makeCalendar,
  timeComment,
  todayLocal,
  validateResponse,
  type Invitation,
} from "@/lib/invitation-rules";
import { APP_NAME } from "@/lib/brand";
import { siteMeta } from "@/lib/site-meta";
const guestQuery = (slug: string) =>
  queryOptions({
    queryKey: ["invitation", slug],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_invitation_by_slug", { p_slug: slug });
      if (error) throw error;
      return data[0] || null;
    },
  });
export const Route = createFileRoute("/i/$slug")({
  head: () => ({
    meta: [
      ...siteMeta(
        `Un plan pour toi — ${APP_NAME}`,
        "Une enveloppe privée. Fais sauter le sceau si tu assumes.",
      ),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(guestQuery(params.slug)),
  component: Guest,
});
function Guest() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(guestQuery(slug));
  return (
    <main className="guest-page">
      <Link to="/" className="wordmark guest-brand">
        {APP_NAME}
      </Link>
      {data ? (
        <Experience invitation={data} />
      ) : (
        <div className="guest-content">
          <LockKeyhole className="mx-auto size-9 text-primary" strokeWidth={1.2} />
          <h1>
            Ce plan n’est plus
            <br />
            <em className="text-primary">sur la table.</em>
          </h1>
          <p>Le lien est incorrect ou l’invitation a été supprimée.</p>
          <Button variant="outline" asChild>
            <Link to="/">
              Retour à l’accueil
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      )}
    </main>
  );
}
const taunts = [
  "Mouais, bof",
  "Même pas en rêve ?",
  "Mauvaise pioche.",
  "Tu fuis déjà ?",
  "Allez, fais pas ta difficile.",
  "Le bouton a décidé pour toi.",
];
const capturePhrases = [
  "C’est gravé dans le marbre numérique.",
  "Preuve enregistrée dans la matrice.",
  "Même ton wifi est désormais témoin.",
  "Le conseil des plans béton valide ce rendez-vous.",
];
type Step = "envelope" | "question" | "selection" | "confirmed";
function Experience({ invitation }: { invitation: Invitation }) {
  const [step, setStep] = useState<Step>("envelope");
  const [opening, setOpening] = useState(false);
  const [sealTeased, setSealTeased] = useState(false);
  const [dodges, setDodges] = useState(0);
  const [position, setPosition] = useState({ x: 35, y: 70 });
  const area = useRef<HTMLDivElement>(null);
  const [option, setOption] = useState(invitation.selected_option || "");
  const [selectedTime, setSelectedTime] = useState(invitation.selected_time?.slice(0, 5) || "");
  const [captureCount, setCaptureCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(invitation);
  const reduced = useReducedMotion();
  function openEnvelope() {
    if (opening) return;
    setOpening(true);
    window.setTimeout(
      () => setStep(invitation.status === "accepted" ? "confirmed" : "question"),
      reduced ? 0 : 850,
    );
  }
  function dodge() {
    const width = area.current?.clientWidth || 280;
    const next = dodges + 1;
    setDodges(next);
    setPosition({
      x: Math.random() * Math.max(0, 100 - (200 / width) * 100),
      y: 60 + Math.random() * 65,
    });
  }
  function accept() {
    if (!reduced)
      confetti({
        particleCount: 95,
        spread: 75,
        origin: { y: 0.6 },
        disableForReducedMotion: true,
      });
    setStep("selection");
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const date = String(f.get("date") || "");
    const message = validateResponse(
      option,
      date,
      selectedTime,
      activityOptions(invitation).map((o) => o.title),
    );
    if (message) {
      toast.error(message);
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("respond_to_invitation", {
      p_slug: invitation.slug,
      p_option: option,
      p_date: date,
      p_time: selectedTime,
      p_note: String(f.get("note") || ""),
    });
    setBusy(false);
    if (error || !data[0]) {
      toast.error(error?.message || "Le plan n’a pas été enregistré. Réessaie.");
      return;
    }
    setResult(data[0]);
    setStep("confirmed");
  }
  function download() {
    const content = makeCalendar(result);
    const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "affaire-conclue.ics";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function capture() {
    if (!reduced)
      confetti({
        particleCount: 65,
        spread: 105,
        startVelocity: 28,
        origin: { y: 0.7 },
        disableForReducedMotion: true,
      });
    setCaptureCount((count) => count + 1);
  }
  const proof = capturePhrases[(captureCount - 1) % capturePhrases.length] ?? capturePhrases[0];
  return (
    <div className="guest-content">
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: reduced ? 0 : 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduced ? 0 : -10 }}
          transition={{ duration: reduced ? 0 : 0.3 }}
        >
          {step === "envelope" && (
            <>
              <span className="micro text-primary">Pour {invitation.guest_name}</span>
              <div>
                <Button
                  className={`envelope-button ${opening ? "opening" : ""} ${sealTeased ? "teased" : ""}`}
                  aria-label="Ouvrir l’enveloppe"
                  onClick={openEnvelope}
                  onMouseEnter={() => setSealTeased(true)}
                  onMouseLeave={() => setSealTeased(false)}
                  onTouchStart={() => setSealTeased(true)}
                  disabled={opening}
                >
                  <span className="envelope-letter">Pour {invitation.guest_name}</span>
                  <span className="envelope-body" />
                  <span className="envelope-flap" />
                  <span className="envelope-seal">à.</span>
                </Button>
              </div>
              <div className="seal-tease-slot" aria-live="polite">
                <AnimatePresence>
                  {sealTeased && !opening && (
                    <motion.p
                      className="seal-tease"
                      initial={{ opacity: 0, y: reduced ? 0 : 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: reduced ? 0 : 0.2 }}
                    >
                      Allez, fais pas semblant, clique.
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
              <p>Fais sauter le sceau si t’assumes.</p>
            </>
          )}
          {step === "question" && (
            <div className="question-card">
              <span className="micro text-primary">{invitation.guest_name}, à toi de jouer.</span>
              {invitation.custom_message && (
                <p className="mt-6 whitespace-pre-wrap">{invitation.custom_message}</p>
              )}
              <h1>
                On se fait un date,
                <br />
                <em className="text-primary">toi et moi ?</em>
              </h1>
              <p>— {invitation.sender_name}</p>
              <div className="question-actions" ref={area}>
                <Button
                  className={`positive-button h-12 ${dodges > 2 ? "px-10" : "px-6"}`}
                  onClick={accept}
                >
                  Banco, on y va
                  <ArrowRight />
                </Button>
                {dodges < 6 && (
                  <Button
                    variant="outline"
                    className="dodging-button"
                    style={
                      {
                        "--dodge-x": `${position.x}%`,
                        "--dodge-y": `${position.y}px`,
                        "--dodge-scale": Math.max(0.5, 1 - dodges * 0.09),
                      } as CSSProperties
                    }
                    onMouseEnter={dodge}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      dodge();
                    }}
                    onClick={dodge}
                  >
                    {taunts[dodges]}
                  </Button>
                )}
              </div>
            </div>
          )}
          {step === "selection" && (
            <>
              <span className="micro text-primary">Bien vu.</span>
              <h1>
                Maintenant, choisis
                <br />
                <em className="text-primary">ton poison.</em>
              </h1>
              <div role="group" aria-label="Choisir une activité">
                {activityOptions(invitation).map((o, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    className={`activity-choice ${option === o.title ? "chosen" : ""}`}
                    aria-pressed={option === o.title}
                    onClick={() => setOption(o.title)}
                  >
                    <span className="activity-emoji">{o.icon}</span>
                    <span className="flex-1">{o.title}</span>
                    {option === o.title ? (
                      <Check className="text-primary" />
                    ) : (
                      <ArrowUpRight className="text-muted-foreground" />
                    )}
                  </Button>
                ))}
              </div>
              <form className="guest-form" onSubmit={submit}>
                <div className="form-grid">
                  <label className="field">
                    Le jour
                    <input type="date" name="date" min={todayLocal()} required />
                  </label>
                  <label className="field">
                    L’heure
                    <input
                      type="time"
                      name="time"
                      value={selectedTime}
                      onChange={(event) => setSelectedTime(event.target.value)}
                      required
                    />
                    <span className="time-reaction" aria-live="polite">
                      {timeComment(selectedTime)}
                    </span>
                  </label>
                </div>
                <label className="field">
                  Un détail à me préciser avant qu’on se capte ?
                  <textarea
                    name="note"
                    maxLength={1000}
                    placeholder="Un petit mot, si t’as quelque chose à ajouter."
                  />
                </label>
                <Button className="h-12 w-full" type="submit" disabled={busy}>
                  {busy ? "On cale ça…" : "C’est validé"}
                  <ArrowRight />
                </Button>
              </form>
            </>
          )}
          {step === "confirmed" && (
            <>
              <div className="mx-auto mb-7 flex size-16 items-center justify-center rounded-full bg-secondary text-primary">
                <Check className="size-7" strokeWidth={1.4} />
              </div>
              <span className="micro text-primary">Le plan est calé</span>
              <h1>
                Affaire <em className="text-primary">conclue.</em>
              </h1>
              <p>Ne sois pas en retard, j’aime pas attendre.</p>
              <article className="appointment-certificate" aria-label="Certificat de rendez-vous">
                <header className="certificate-header">
                  <Stamp className="size-4" strokeWidth={1.5} />
                  <span>CERTIFICAT DE RENDEZ-VOUS</span>
                  <span className="certificate-dossier">DOSSIER #{dossierNumber(result.id)}</span>
                </header>
                <div className="certificate-body">
                  <span className="micro text-muted-foreground">Décerné à</span>
                  <strong className="certificate-guest">{result.guest_name}</strong>
                  <div className="certificate-event">
                    <span className="micro text-muted-foreground">Le programme</span>
                    <strong>{result.selected_option}</strong>
                  </div>
                  <div className="certificate-details">
                    <div>
                      <span>Le jour</span>
                      <strong>{result.selected_date ? dateLabel(result.selected_date) : ""}</strong>
                    </div>
                    <div>
                      <span>L’heure</span>
                      <strong>{result.selected_time?.slice(0, 5)}</strong>
                    </div>
                  </div>
                  <p className="certificate-terms">
                    Aucune annulation acceptée sans motif valable.
                  </p>
                  <div className="certificate-proof-slot" aria-live="polite">
                    <AnimatePresence mode="wait">
                      {captureCount > 0 && (
                        <motion.p
                          key={captureCount}
                          className="certificate-proof"
                          initial={{ opacity: 0, scale: reduced ? 1 : 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: reduced ? 0 : 0.22 }}
                        >
                          {proof}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </article>
              <div className="confirmation-actions">
                <Button className="h-12 px-7" onClick={download}>
                  <CalendarPlus />
                  Ajouter au calendrier
                </Button>
                <Button
                  variant="outline"
                  className="h-12 px-7 hover:bg-secondary hover:text-primary"
                  onClick={capture}
                >
                  <Camera />
                  Capturer l’instant
                </Button>
              </div>
              <div className="hero-meta mt-6 justify-center">
                <LockKeyhole className="size-3" />
                Tout reste entre nous.
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
