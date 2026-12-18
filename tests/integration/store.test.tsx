import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import Dexie from "dexie";
import { render, fireEvent, screen } from "@testing-library/react";
import { readAll, openDB, restore, defaults } from "../../src/database";
import { Calculator } from "../../src/features/Lab";
it("migrates existing names and notes", async () => {
  const v1 = new Dexie("migration");
  v1.version(1).stores({
    preferences: "id",
    attempts: "id,topic,date",
    notes: "id",
  });
  await v1.table("preferences").put({ id: "user", name: "Jo" });
  await v1.table("notes").put({ id: "1", text: "ß" });
  v1.close();
  const db = openDB("migration");
  expect(await db.preferences.get("user")).toEqual({ ...defaults, name: "Jo" });
  expect((await db.notes.get("1"))?.text).toBe("ß");
  await db.delete();
});
it("persists and validates restore before replacing", async () => {
  const db = openDB("roundtrip");
  await db.preferences.put(defaults);
  db.close();
  await db.open();
  const data = await readAll(db);
  await db.preferences.clear();
  await restore({ version: 2, data }, db);
  expect(await db.preferences.get("user")).toEqual(defaults);
  await expect(
    restore({ version: 2, data: { ...data, reviews: [{ id: "bogus" }] } }, db),
  ).rejects.toThrow();
  expect(await readAll(db)).toEqual(data);
  await db.delete();
});
it("updates the visible adjective suffix", () => {
  render(<Calculator adj />);
  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
    "dem guten Mann",
  );
  fireEvent.change(screen.getByRole("combobox", { name: "Kasus" }), {
    target: { value: "Nominativ" },
  });
  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
    "der gute Mann",
  );
});
