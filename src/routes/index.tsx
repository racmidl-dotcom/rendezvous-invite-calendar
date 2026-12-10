import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  LockKeyhole,
  MoveUpRight,
  Send,
  Sparkles,
  CalendarDays,
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { siteMeta } from "@/lib/site-meta";
import { APP_NAME } from "@/lib/brand";
import envelope from "@/assets/sealed-envelope.asset.json";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: siteMeta(
      `${APP_NAME} — Pas de chichi. Juste un plan.`,
      "Un lien privé, une question et un rendez-vous. Pas besoin d’un roman, à toi de jouer.",
    ),
  }),
  component: Index,
});
function Index() {
  const protocol = [
    {
      number: "01",
      title: "Je pose les cartes",
      text: "Ton prénom, une pique bien sentie et trois options qui changent de l’ordinaire.",
      Icon: Send,
    },
    {
      number: "02",
      title: "À toi de jouer",
      text: "Un lien privé, une enveloppe à faire sauter et un choix assez simple.",
      Icon: Sparkles,
    },
    {
      number: "03",
      title: "On cale ça",
      text: "Tu choisis le programme, le jour et l’heure. Après, on arrête de parler et on passe aux actes.",
      Icon: CalendarDays,
    },
  ];
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
          >
            <div className="micro text-primary flex items-center gap-3">
              <span className="h-px w-6 bg-primary" />
              Pas de chichi. Juste un plan.
            </div>
            <h1>
              T’as un truc
              <br />à me dire.
              <br />
              <em>Ou pas.</em>
            </h1>
            <p className="hero-description">
              Pas besoin d’un roman. Un lien, une question,
              <br className="hidden sm:block" /> et on voit si tu suis.
            </p>
            <Button asChild size="lg" className="mt-6 h-12 gap-5 rounded-sm px-6 text-xs">
              <Link to="/admin">
                Entrer dans mon espace
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <div className="hero-meta">
              <LockKeyhole className="size-3" />
              Zone privée. Ce qui se passe ici reste entre nous.
            </div>
          </motion.div>
          <motion.div
            className="hero-art"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.15 }}
          >
            <img
              src={envelope.url}
              alt="Une enveloppe en papier ivoire fermée par un sceau bordeaux"
              fetchPriority="high"
            />
            <span className="art-note">Ça reste entre nous.</span>
          </motion.div>
        </section>
        <section className="protocol">
          <div className="protocol-heading">
            <div>
              <span className="micro text-primary">Le protocole</span>
              <h2>
                Simple. <em>Efficace.</em>
              </h2>
            </div>
            <p className="protocol-subtitle">
              Zéro prise de tête, du premier clic
              <br />
              jusqu’au rendez-vous.
            </p>
          </div>
          <div className="protocol-grid">
            {protocol.map(({ number, title, text, Icon }) => (
              <article className="protocol-item" key={number}>
                <span className="protocol-number">{number}</span>
                <Icon className="protocol-icon size-5" strokeWidth={1.3} />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="vault">
          <LockKeyhole className="size-8 text-primary" strokeWidth={1.2} />
          <div>
            <h3>Tout reste dans le coffre.</h3>
            <p>Lien privé. Pas de spectateurs, pas de public.</p>
          </div>
          <MoveUpRight className="ml-8 hidden size-5 text-primary sm:block" strokeWidth={1.2} />
        </section>
        <section className="closing">
          <span className="micro text-primary">À toi de jouer</span>
          <h2 className="mt-5!">
            Pas de grands discours.
            <br />
            <em>Juste du caractère.</em>
          </h2>
          <p>À toi de voir si tu joues le jeu.</p>
          <Button variant="link" asChild className="mt-3 gap-3 text-xs">
            <Link to="/admin">
              On y va ?<ArrowUpRight className="size-4" />
            </Link>
          </Button>
        </section>
      </main>
      <footer className="site-footer">
        <Link to="/" className="wordmark footer-wordmark">
          {APP_NAME}
        </Link>
        <span>Un plan. Pas un roman.</span>
        <span>© {new Date().getFullYear()}</span>
      </footer>
    </>
  );
}
