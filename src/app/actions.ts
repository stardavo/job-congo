"use server";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/session";
import { collectAll } from "@/pipeline/collect";

/** Lance la collecte de toutes les sources à la demande (sans attendre la tâche de la nuit). */
export async function collectNow() {
  await requireSession();
  await collectAll();
  revalidatePath("/");
  revalidatePath("/sources");
}
