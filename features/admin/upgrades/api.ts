import type { Upgrade, UpgradeInput } from "./types";

const BASE = "/api/admin/upgrades";
const one = (id: string) => `${BASE}/${encodeURIComponent(id)}`;
const JSON_HEADERS = { "Content-Type": "application/json" };

async function readJson<T>(res: Response, fallback: string): Promise<T> {
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const message = json?.error || json?.message;
    throw new Error(typeof message === "string" && message ? message : fallback);
  }
  return (json?.data ?? json) as T;
}

export async function fetchUpgrades(): Promise<Upgrade[]> {
  return readJson(await fetch(BASE, { cache: "no-store" }), "Couldn't load upgrades");
}

export async function createUpgrade(body: UpgradeInput): Promise<Upgrade> {
  return readJson(
    await fetch(BASE, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(body) }),
    "Couldn't create the upgrade",
  );
}

export async function updateUpgrade(id: string, body: Partial<UpgradeInput>): Promise<Upgrade> {
  return readJson(
    await fetch(one(id), { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify(body) }),
    "Couldn't save the upgrade",
  );
}

export async function deleteUpgrade(id: string): Promise<void> {
  return readJson(await fetch(one(id), { method: "DELETE" }), "Couldn't delete the upgrade");
}

export async function reorderUpgrades(ids: string[]): Promise<Upgrade[]> {
  return readJson(
    await fetch(`${BASE}/order`, { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify({ ids }) }),
    "Couldn't reorder upgrades",
  );
}
