/**
 * The rental business's details, used by the legal pages (and anywhere else that needs them).
 * Empty values render as a highlighted [do uzupełnienia] placeholder, so a missing field is visible on the page.
 */
export const COMPANY = {
  /** Full registered name, e.g. "Jan Kowalski Wendrovan" (as in CEIDG/KRS). */
  name: "",
  /** Street, postcode and town of the registered address. */
  address: "",
  nip: "",
  /** REGON, optional. */
  regon: "",
  email: "",
  phone: "",
}

/** Date the current versions of the legal pages take effect, shown at their top. */
export const LEGAL_EFFECTIVE = "[data wejścia w życie]"
