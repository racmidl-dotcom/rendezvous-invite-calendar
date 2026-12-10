import { createFileRoute, useRouter } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  LockKeyhole,
  LogOut,
  Plus,
  Copy,
  Eye,
  Trash2,
  RefreshCw,
  EyeOff,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME } from "@/lib/brand";
import { siteMeta } from "@/lib/site-meta";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { InvitationEditor, copyText, invitationLink } from "@/components/invitation-editor";
import { dateLabel } from "@/lib/invitation-rules";
const PAGE_SIZE = 50;
const invitationsQuery = (page: number) =>
  queryOptions({
    queryKey: ["invitations", page],
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("invitations")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
      if (error) throw error;
      return { rows: data, total: count || 0 };
    },
  });
export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      ...siteMeta(
        `Espace Admin — ${APP_NAME}`,
        "L’espace privé pour poser les cartes et retrouver les réponses.",
      ),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  beforeLoad: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { isAdmin: false };
    const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
    return { isAdmin: !error && data === true };
  },
  loader: async ({ context }) => {
    if (context.isAdmin) await context.queryClient.ensureQueryData(invitationsQuery(0));
  },
  component: Admin,
});
function Admin() {
  const { isAdmin } = Route.useRouteContext();
  return (
    <div className="private-page">
      <SiteHeader admin />
      {isAdmin ? <AdminSpace /> : <Login />}
    </div>
  );
}
function Login() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const number = String(f.get("phone") || "").replace(/\s/g, "");
    const password = String(f.get("password") || "");
    if (!/^\d{8,15}$/.test(number)) {
      setError("Vérifie ton numéro.");
      setBusy(false);
      return;
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: `${number}@admin.local`,
      password,
    });
    if (error || !data.user) {
      setError("Numéro ou mot de passe incorrect.");
      setBusy(false);
      return;
    }
    const role = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    if (role.error || !role.data) {
      await supabase.auth.signOut();
      setError("Cet espace est réservé à l’administrateur.");
      setBusy(false);
      return;
    }
    await router.invalidate();
    setBusy(false);
  }
  return (
    <main className="login-layout">
      <div className="login-panel">
        <LockKeyhole className="size-7 text-primary" strokeWidth={1.3} />
        <div className="micro mt-6 text-primary">Accès réservé</div>
        <h1>
          Ton espace.
          <br />
          <em className="text-primary">Tes règles.</em>
        </h1>
        <p className="mb-8">Le coffre ne s’ouvre pas tout seul.</p>
        <form onSubmit={submit}>
          <label className="field">
            Numéro de téléphone
            <input
              type="tel"
              name="phone"
              autoComplete="username"
              placeholder="Ton numéro"
              required
            />
          </label>
          <label className="field">
            Mot de passe
            <div className="relative">
              <input
                className="pr-12!"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Ton mot de passe"
                required
              />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                className="absolute right-1 top-1"
                title={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </Button>
            </div>
          </label>
          {error && (
            <p role="alert" className="mb-5 text-destructive!">
              {error}
            </p>
          )}
          <Button className="h-12 w-full justify-between" type="submit" disabled={busy}>
            {busy ? "On vérifie…" : "Entrer dans mon espace"}
            <ArrowRight />
          </Button>
        </form>
        <div className="hero-meta justify-center mt-6">
          <LockKeyhole className="size-3" />
          Zone privée. Pas de spectateurs.
        </div>
      </div>
    </main>
  );
}
function AdminSpace() {
  const router = useRouter();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [deleting, setDeleting] = useState<string | null>(null);
  const { data, isFetching } = useSuspenseQuery(invitationsQuery(page));
  async function logout() {
    await client.cancelQueries();
    client.clear();
    await supabase.auth.signOut();
    await router.navigate({ to: "/admin", replace: true });
    await router.invalidate();
  }
  async function remove(id: string) {
    if (!window.confirm("Supprimer cette invitation ? Le lien ne fonctionnera plus.")) return;
    setDeleting(id);
    const { error } = await supabase.from("invitations").delete().eq("id", id);
    setDeleting(null);
    if (error) {
      toast.error("La suppression a échoué.");
      return;
    }
    toast.success("Invitation supprimée.");
    await client.invalidateQueries({ queryKey: ["invitations"] });
  }
  return (
    <main className="admin-main">
      <div className="admin-heading">
        <div>
          <span className="micro text-primary">Le coffre</span>
          <h1>
            Les cartes sont <em className="text-primary">sur la table.</em>
          </h1>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={logout}>
            <LogOut />
            Déconnexion
          </Button>
          <Button onClick={() => setOpen(true)}>
            <Plus />
            Nouvelle invitation
          </Button>
        </div>
      </div>
      <div className="admin-stats">
        <span>
          <strong>{data.total}</strong> invitations
        </span>
        <span className="ml-auto">
          <Button
            variant="ghost"
            size="icon"
            title="Actualiser les réponses"
            aria-label="Actualiser les réponses"
            disabled={isFetching}
            onClick={() => client.invalidateQueries({ queryKey: ["invitations"] })}
          >
            <RefreshCw className={isFetching ? "animate-spin" : ""} />
          </Button>
        </span>
      </div>
      <div className="invitation-list">
        {data.rows.length === 0 ? (
          <div className="py-16 text-center">
            <SendEmpty />
            <h2 className="mt-5 text-3xl">Personne dans le viseur. Pour l’instant.</h2>
            <Button className="mt-6" onClick={() => setOpen(true)}>
              <Plus />
              Poser les premières cartes
            </Button>
          </div>
        ) : (
          data.rows.map((i) => (
            <article className="invitation-row" key={i.id}>
              <div>
                <div className="mb-3 flex items-center gap-4">
                  <h3>{i.guest_name}</h3>
                  <span className={`status ${i.status === "accepted" ? "accepted" : ""}`}>
                    {i.status === "accepted" ? "Acceptée" : "En attente"}
                  </span>
                </div>
                <p>
                  De {i.sender_name} · {new Date(i.created_at).toLocaleDateString("fr-FR")}
                </p>
                {i.status === "accepted" && (
                  <>
                    <p className="text-primary!">
                      {i.selected_option} · {i.selected_date ? dateLabel(i.selected_date) : ""} à{" "}
                      {i.selected_time?.slice(0, 5)}
                    </p>
                    {i.guest_note && <p>« {i.guest_note} »</p>}
                    <p>
                      Réponse reçue le{" "}
                      {i.responded_at ? new Date(i.responded_at).toLocaleString("fr-FR") : ""}
                    </p>
                  </>
                )}
              </div>
              <div className="row-actions">
                <Button
                  variant="ghost"
                  size="icon"
                  title="Copier le lien"
                  aria-label={`Copier le lien de ${i.guest_name}`}
                  onClick={() => copyText(invitationLink(i.slug))}
                >
                  <Copy />
                </Button>
                <Button variant="ghost" size="icon" asChild title="Prévisualiser">
                  <a
                    href={invitationLink(i.slug)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Prévisualiser l’invitation de ${i.guest_name}`}
                  >
                    <Eye />
                  </a>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Supprimer"
                  aria-label={`Supprimer l’invitation de ${i.guest_name}`}
                  disabled={deleting === i.id}
                  onClick={() => remove(i.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            </article>
          ))
        )}
      </div>
      {data.total > PAGE_SIZE && (
        <div className="mt-6 flex items-center justify-center gap-6">
          <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Précédent
          </Button>
          <span className="text-xs">
            Page {page + 1} sur {Math.ceil(data.total / PAGE_SIZE)}
          </span>
          <Button
            variant="outline"
            disabled={(page + 1) * PAGE_SIZE >= data.total}
            onClick={() => setPage(page + 1)}
          >
            Suivant
          </Button>
        </div>
      )}
      <InvitationEditor
        open={open}
        onOpenChange={setOpen}
        onCreated={() => {
          setPage(0);
          client.invalidateQueries({ queryKey: ["invitations"] });
        }}
      />
    </main>
  );
}
function SendEmpty() {
  return <LockKeyhole className="mx-auto size-9 text-primary" strokeWidth={1.1} />;
}
