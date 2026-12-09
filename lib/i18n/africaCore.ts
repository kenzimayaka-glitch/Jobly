/** Complete static dictionaries for the four additional active languages.
 * Parity of keys and interpolation is enforced in CI; linguistic review remains separate.
 */
import type {DictKey} from "./dictionary";
import {ar} from "./africaAr";
import {pt} from "./africaPt";
import {es} from "./africaEs";
import {sw} from "./africaSw";
export const AFRICA_CORE={ar,pt,es,sw} satisfies Record<"ar"|"pt"|"es"|"sw",Record<DictKey,string>>;
