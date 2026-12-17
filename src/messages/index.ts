import { en } from "./en";
import { ja } from "./ja";

// At document-start the HTML element may not exist yet. Read Studio's
// language when mounting controls, including region tags such as ja-JP.
export function getMessages() {
  return /^ja(?:-|$)/i.test(document.documentElement.lang) ? ja : en;
}
