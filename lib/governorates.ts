/** Where the shopper's chosen governorate is kept between the cart and checkout. */
export const SHIP_GOV_KEY = "nx_ship_gov";

export const GOVERNORATES = [
  "Cairo", "Giza", "Alexandria", "Qalyubia", "Sharqia", "Dakahlia", "Gharbia", "Monufia", "Beheira",
  "Kafr El Sheikh", "Damietta", "Port Said", "Ismailia", "Suez", "Faiyum", "Beni Suef", "Minya", "Asyut",
  "Sohag", "Qena", "Luxor", "Aswan", "Red Sea", "New Valley", "Matrouh", "North Sinai", "South Sinai",
] as const;

export function governorateLabel(value: string, localized: readonly string[]) {
  const i = (GOVERNORATES as readonly string[]).indexOf(value);
  return i >= 0 ? localized[i] ?? value : value;
}

export type Governorate = (typeof GOVERNORATES)[number];

/**
 * Where delivery actually happens today: Aswan, plus Cairo through the train handover.
 * Every other governorate is future; it stays selectable (the owner may agree a delivery on WhatsApp)
 * but is never presented as covered.
 */
export const SERVED_GOVERNORATES = ["Aswan", "Cairo"] as const satisfies readonly Governorate[];
export const isServed = (g: string) => (SERVED_GOVERNORATES as readonly string[]).includes(g);
