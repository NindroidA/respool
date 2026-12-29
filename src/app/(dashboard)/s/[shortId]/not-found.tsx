import Link from "next/link";
import { QrCode } from "lucide-react";

export default function SpoolLabelNotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-(--accent-jade-muted)">
        <QrCode className="h-6 w-6 text-jade" />
      </div>
      <h1 className="text-lg font-semibold text-foreground">
        No spool for this label
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The spool was deleted, or it belongs to another account.
      </p>
      <Link
        href="/spools"
        className="mt-6 inline-flex items-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-(--bg-card-hover)"
      >
        See your spools
      </Link>
    </div>
  );
}
