import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;

/** Connexion paresseuse : aucune connexion n'est ouverte au chargement du module. */
export function db() {
  if (!_db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL manquante (voir .env.example)");
    _db = drizzle(neon(url), { schema });
  }
  return _db;
}
