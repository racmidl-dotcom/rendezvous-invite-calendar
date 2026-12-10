import { useState, type FormEvent } from "react";
import { Copy, Send, ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Invitation } from "@/lib/invitation-rules";
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copié. À toi de jouer.");
  } catch {
    toast.error("La copie est bloquée par le navigateur.");
  }
}
export function invitationLink(slug: string) {
  return `${window.location.origin}/i/${slug}`;
}
export function InvitationEditor({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<Invitation | null>(null);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const str = (key: string) => String(form.get(key) || "").trim();
    const { data, error } = await supabase
      .from("invitations")
      .insert({
        guest_name: str("guest_name"),
        sender_name: str("sender_name"),
        custom_message: str("custom_message"),
        option_1_title: str("option_1_title"),
        option_1_icon: str("option_1_icon"),
        option_2_title: str("option_2_title"),
        option_2_icon: str("option_2_icon"),
        option_3_title: str("option_3_title"),
        option_3_icon: str("option_3_icon"),
      })
      .select()
      .single();
    setBusy(false);
    if (error) {
      toast.error("L’invitation n’a pas été créée. Réessaie.");
      return;
    }
    setCreated(data);
    onCreated();
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        onOpenChange(value);
        if (!value) setCreated(null);
      }}
    >
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogTitle className="font-display text-3xl font-medium">
          {created ? "Les cartes sont posées." : "Pose les cartes."}
        </DialogTitle>
        <DialogDescription>
          {created
            ? "Le lien est prêt. Fais passer le message."
            : "Un prénom, une accroche. Le reste, c’est à elle de voir."}
        </DialogDescription>
        {created ? (
          <div className="space-y-5">
            <label className="field">
              Ton lien privé
              <input
                value={invitationLink(created.slug)}
                readOnly
                onFocus={(e) => e.target.select()}
              />
            </label>
            <Button className="w-full" onClick={() => copyText(invitationLink(created.slug))}>
              <Copy />
              Copier le lien
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() =>
                copyText(
                  `${created.guest_name}, j’ai un truc pour toi. Fais sauter le sceau si t’assumes. ${invitationLink(created.slug)}`,
                )
              }
            >
              <Send />
              Copier le message WhatsApp
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => onOpenChange(false)}>
              <Check />
              C’est parti
            </Button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="form-grid">
              <label className="field">
                Son prénom
                <input name="guest_name" required maxLength={80} placeholder="Son prénom" />
              </label>
              <label className="field">
                Ton prénom
                <input name="sender_name" required maxLength={80} placeholder="Ton prénom" />
              </label>
            </div>
            <label className="field">
              Ton accroche
              <textarea
                name="custom_message"
                maxLength={1000}
                placeholder="J’ai un plan. Et je crois que tu devrais en faire partie."
              />
            </label>
            <p className="micro mb-4 text-primary">Les trois programmes</p>
            {[
              { title: "Balade + soirée film", icon: "🎬✨" },
              { title: "Invitation au resto (Leti)", icon: "🍷🕯️" },
              { title: "Glace", icon: "🍦🌸" },
            ].map((option, index) => (
              <label className="field" key={index}>
                Option {index + 1}
                <div className="activity-editor">
                  <input
                    aria-label={`Icône option ${index + 1}`}
                    name={`option_${index + 1}_icon`}
                    defaultValue={option.icon}
                    required
                    maxLength={20}
                  />
                  <input
                    aria-label={`Activité option ${index + 1}`}
                    name={`option_${index + 1}_title`}
                    defaultValue={option.title}
                    required
                    maxLength={120}
                  />
                </div>
              </label>
            ))}
            <Button type="submit" className="w-full h-11" disabled={busy}>
              {busy ? "On prépare le plan…" : "Créer mon invitation"}
              <ArrowRight />
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
