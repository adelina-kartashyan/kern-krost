/** Demo staff for the bakery view. PINs are shown on the sign-in screen — this is not real security. */
export type Role = "owner" | "counter";
export type Staff = { id: string; name: string; role: Role; pin: string };

export const STAFF: Staff[] = [
  { id: "clara", name: "Clara", role: "owner", pin: "1234" },
  { id: "thomas", name: "Thomas", role: "owner", pin: "2468" },
  { id: "jonas", name: "Jonas", role: "counter", pin: "1111" },
  { id: "lena", name: "Lena", role: "counter", pin: "2222" },
];

export const ROLE_LABEL: Record<Role, string> = { owner: "Owner", counter: "Counter" };
