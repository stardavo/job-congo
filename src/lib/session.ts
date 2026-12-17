import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isValidSessionToken, SESSION_COOKIE } from "./auth";

/** À appeler en tête de chaque page et action serveur : double contrôle en plus du proxy. */
export async function requireSession() {
  if (!isValidSessionToken((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/login");
}
