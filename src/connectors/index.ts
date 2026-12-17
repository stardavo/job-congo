import { acpeConnector } from "./acpe";
import type { Connector } from "./types";

/** Registre des connecteurs. Une source ajoutée = une branche + une fiche docs/sources/. */
export const connectors: Connector[] = [acpeConnector];
