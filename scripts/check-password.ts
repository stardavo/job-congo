// Usage : npm run check-password
// Vérifie, sans rien afficher de secret, que le mot de passe tapé correspond à APP_PASSWORD_HASH de .env.local.
// .env.local est lu exactement comme le fait Next.js (npm run dev).
import { loadEnvConfig } from "@next/env";
import { verifyPassword } from "../src/lib/auth";
import { askHidden } from "./prompt";

async function main() {
  loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });
  const stored = process.env.APP_PASSWORD_HASH ?? "";
  if (!/^[0-9a-f]{32}:[0-9a-f]{128}$/.test(stored)) {
    console.error("APP_PASSWORD_HASH est absent ou mal copié dans .env.local (format attendu : 32 caractères, « : », 128 caractères).");
    process.exit(1);
  }
  const pw = await askHidden("Mot de passe à tester : ");
  if (verifyPassword(pw, stored)) {
    console.log("✅ Le mot de passe correspond. Si la connexion échoue encore, arrêtez puis relancez npm run dev.");
  } else {
    console.log("❌ Le mot de passe ne correspond pas. Refaites le hash avec npm run hash-password et collez la nouvelle ligne dans .env.local.");
    process.exit(1);
  }
}

void main();
