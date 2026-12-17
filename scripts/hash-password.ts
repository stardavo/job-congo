// Usage : npm run hash-password -- "votre mot de passe"
import { hashPassword } from "../src/lib/auth";
const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error('Donnez un mot de passe d\'au moins 12 caractères : npm run hash-password -- "..."');
  process.exit(1);
}
console.log(hashPassword(pw));
