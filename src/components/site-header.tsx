import { Link } from "@tanstack/react-router";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { APP_NAME } from "@/lib/brand";
import { Button } from "@/components/ui/button";
export function SiteHeader({ admin = false }: { admin?: boolean }) {
  return (
    <header className="site-header">
      <Link to="/" className="wordmark">
        {APP_NAME}
      </Link>
      <div className="header-note">
        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
        Pas de chichi. Juste un plan.
      </div>
      <Button asChild variant="ghost" className="gap-2 text-xs text-primary">
        <Link to={admin ? "/" : "/admin"}>
          {admin ? (
            "Retour à l’accueil"
          ) : (
            <>
              <LockKeyhole className="size-3.5" />
              Espace Admin
            </>
          )}
          <ArrowUpRight className="size-3.5" />
        </Link>
      </Button>
    </header>
  );
}
