import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-helpers";

interface Props {
  params: Promise<{ shortId: string }>;
}

// Label QR codes open this page
export default async function SpoolLabelPage({ params }: Props) {
  const { shortId } = await params;
  const user = await requireUser();

  // Someone else's spool looks the same as one that doesn't exist
  const spool = await prisma.spool.findFirst({
    where: { shortId, userId: user.id },
    select: { id: true },
  });

  if (!spool) notFound();
  redirect(`/spools/${spool.id}`);
}
