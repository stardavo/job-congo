// Usage : npm run hash-password   (le mot de passe est demandé, il ne s'affiche pas à l'écran)
import { hashPassword, verifyPassword } from "../src/lib/auth";
import { askHidden } from "./prompt";

async function main() {
  if (process.argv[2]) {
    console.error(
      "Ne mettez plus le mot de passe dans la commande (il resterait dans l'historique de PowerShell).\n" +
        "Lancez simplement : npm run hash-password",
    );
    process.exit(1);
  }

  const pw = await askHidden("Mot de passe (12 caractères minimum) : ");
  if (pw.length < 12) {
    console.error("Trop court : 12 caractères minimum.");
    process.exit(1);
  }
  if (pw !== pw.trim()) console.warn("Attention : le mot de passe commence ou finit par une espace.");
  const again = await askHidden("Retapez-le pour confirmer : ");
  if (again !== pw) {
    console.error("Les deux saisies sont différentes. Recommencez.");
    process.exit(1);
  }
  const hash = hashPassword(pw);
  if (!verifyPassword(pw, hash)) {
    console.error("Erreur inattendue : le hash ne se vérifie pas.");
    process.exit(1);
  }
  console.log("\nCopiez la ligne suivante dans .env.local (et la même valeur dans Vercel) :\n");
  console.log(`APP_PASSWORD_HASH=${hash}`);
}

void main();
