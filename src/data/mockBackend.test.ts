import { describe, expect, it } from "vitest";
import { createMockBackend } from "./mockBackend";
import { DEMO_PASSWORD } from "./seed";

describe("faux Firebase", () => {
  it("refuse un mauvais mot de passe et accepte un compte de démo", async () => {
    const b = createMockBackend();
    await expect(b.signIn("mj@demo.local", "faux")).rejects.toThrow(/refusée/);
    const users: (string | null)[] = [];
    b.onAuthChange((u) => users.push(u?.email ?? null));
    await b.signIn("mj@demo.local", DEMO_PASSWORD);
    await Promise.resolve();
    expect(users).toContain("mj@demo.local");
  });

  it("lit, écrit avec fusion et notifie les abonnés", async () => {
    const b = createMockBackend();
    const seen: unknown[] = [];
    b.subscribeDoc<{ list: string[] }>("shared/unlocked", (d) => seen.push(d?.list));
    await b.setDoc("shared/unlocked", { extra: true }, { merge: true });
    const doc = await b.getDoc<{ list: string[]; extra: boolean }>("shared/unlocked");
    expect(doc).toEqual({ list: ["earth"], extra: true });
    expect(seen.length).toBeGreaterThan(0);
  });

  it("liste une collection sans ses sous-collections", async () => {
    const b = createMockBackend();
    await b.setDoc("realms/edinburgh/pins/p1", { x: 1 });
    const pins = await b.listCollection("realms/edinburgh/pins");
    expect(pins.map((p) => p.id)).toContain("p1");
    expect(pins.every((p) => !p.id.includes("/"))).toBe(true);
    const chars = await b.listCollection("characters");
    expect(chars).toHaveLength(2);
  });

  it("rejette un chemin de document invalide", async () => {
    const b = createMockBackend();
    await expect(b.getDoc("characters")).rejects.toThrow(/invalide/);
  });
});
