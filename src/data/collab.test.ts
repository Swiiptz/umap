import { describe, expect, it, vi } from "vitest";
import { FirestoreProvider, collabPaths } from "./collab";
import { createMockBackend } from "./mockBackend";

const tick = () => new Promise((r) => setTimeout(r, 0));

describe("co-écriture par Firestore", () => {
  it("fait passer le texte d'un client à l'autre, dans les deux sens", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const b = createMockBackend();
    const a = new FirestoreProvider(b, "fiche-1", "u-a");
    const c = new FirestoreProvider(b, "fiche-1", "u-c");
    await vi.advanceTimersByTimeAsync(10);

    a.doc.getText("t").insert(0, "Brouillard");
    await vi.advanceTimersByTimeAsync(300);
    expect(c.doc.getText("t").toString()).toBe("Brouillard");

    c.doc.getText("t").insert(10, " de Greyfriars");
    a.doc.getText("t").insert(0, "Le ");
    await vi.advanceTimersByTimeAsync(300);
    expect(a.doc.getText("t").toString()).toBe("Le Brouillard de Greyfriars");
    expect(c.doc.getText("t").toString()).toBe(a.doc.getText("t").toString());

    a.destroy();
    c.destroy();
    vi.useRealTimers();
  });

  it("compacte une longue pile sans rien perdre", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const b = createMockBackend();
    const a = new FirestoreProvider(b, "fiche-2", "u-a");
    await vi.advanceTimersByTimeAsync(10);
    for (let i = 0; i < 70; i++) {
      a.doc.getText("t").insert(i, "x");
      await vi.advanceTimersByTimeAsync(300);
    }
    await vi.advanceTimersByTimeAsync(50);
    const stored = await b.listCollection(collabPaths.updates("fiche-2"));
    expect(stored.length).toBeLessThan(20);
    const late = new FirestoreProvider(b, "fiche-2", "u-late");
    await vi.advanceTimersByTimeAsync(10);
    expect(late.doc.getText("t").length).toBe(70);
    a.destroy();
    late.destroy();
    vi.useRealTimers();
    await tick();
  });

  it("partage la présence", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const b = createMockBackend();
    const a = new FirestoreProvider(b, "fiche-3", "u-a");
    const c = new FirestoreProvider(b, "fiche-3", "u-c");
    a.awareness.setLocalStateField("user", { name: "Ailsa", color: "#c66" });
    await vi.advanceTimersByTimeAsync(300);
    const names = [...c.awareness.getStates().values()].map((s) => s.user?.name);
    expect(names).toContain("Ailsa");
    a.destroy();
    await vi.advanceTimersByTimeAsync(10);
    expect([...c.awareness.getStates().values()].map((s) => s.user?.name)).not.toContain("Ailsa");
    c.destroy();
    vi.useRealTimers();
  });
});
