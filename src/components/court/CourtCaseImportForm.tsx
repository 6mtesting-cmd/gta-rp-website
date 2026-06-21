"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type ChargeDraft = {
  chargeName: string;
  chargeCode: string;
  severity: "infraction" | "misdemeanor" | "felony";
};

const FIELD_CLASS =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/20";

export function CourtCaseImportForm() {
  const router = useRouter();
  const [caseNumber, setCaseNumber] = useState("");
  const [characterName, setCharacterName] = useState("");
  const [discordId, setDiscordId] = useState("");
  const [arrestedAt, setArrestedAt] = useState("");
  const [arrestingOfficer, setArrestingOfficer] = useState("");
  const [agency, setAgency] = useState("");
  const [location, setLocation] = useState("");
  const [narrative, setNarrative] = useState("");
  const [charges, setCharges] = useState<ChargeDraft[]>([
    { chargeName: "", chargeCode: "", severity: "misdemeanor" },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function updateCharge(index: number, patch: Partial<ChargeDraft>) {
    setCharges((current) =>
      current.map((charge, i) => (i === index ? { ...charge, ...patch } : charge)),
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/court/cases", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseNumber,
          characterName,
          discordId: discordId || null,
          arrestedAt: arrestedAt ? new Date(arrestedAt).toISOString() : "",
          arrestingOfficer: arrestingOfficer || null,
          agency: agency || null,
          location: location || null,
          narrative: narrative || null,
          charges: charges.map((charge) => ({
            chargeName: charge.chargeName,
            chargeCode: charge.chargeCode || null,
            severity: charge.severity,
          })),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to import case.");
      }
      router.push("/court/records");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Failed to import case.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="mt-8 space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm text-zinc-400">Case number</label>
          <input
            className={FIELD_CLASS}
            value={caseNumber}
            onChange={(e) => setCaseNumber(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm text-zinc-400">Character name</label>
          <input
            className={FIELD_CLASS}
            value={characterName}
            onChange={(e) => setCharacterName(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm text-zinc-400">Discord ID (optional)</label>
          <input
            className={FIELD_CLASS}
            value={discordId}
            onChange={(e) => setDiscordId(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm text-zinc-400">Arrest date</label>
          <input
            type="datetime-local"
            className={FIELD_CLASS}
            value={arrestedAt}
            onChange={(e) => setArrestedAt(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm text-zinc-400">Arresting officer</label>
          <input
            className={FIELD_CLASS}
            value={arrestingOfficer}
            onChange={(e) => setArrestingOfficer(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm text-zinc-400">Agency</label>
          <input
            className={FIELD_CLASS}
            value={agency}
            onChange={(e) => setAgency(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm text-zinc-400">Location</label>
        <input
          className={FIELD_CLASS}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
      </div>

      <div>
        <label className="block text-sm text-zinc-400">Narrative</label>
        <textarea
          className={FIELD_CLASS}
          rows={4}
          value={narrative}
          onChange={(e) => setNarrative(e.target.value)}
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-zinc-300">Charges</p>
          <button
            type="button"
            onClick={() =>
              setCharges((current) => [
                ...current,
                { chargeName: "", chargeCode: "", severity: "misdemeanor" },
              ])
            }
            className="text-sm text-violet-300 hover:text-violet-200"
          >
            Add charge
          </button>
        </div>

        {charges.map((charge, index) => (
          <div key={index} className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-3">
            <input
              className={FIELD_CLASS}
              placeholder="Charge name"
              value={charge.chargeName}
              onChange={(e) => updateCharge(index, { chargeName: e.target.value })}
              required
            />
            <input
              className={FIELD_CLASS}
              placeholder="Code (optional)"
              value={charge.chargeCode}
              onChange={(e) => updateCharge(index, { chargeCode: e.target.value })}
            />
            <select
              className={FIELD_CLASS}
              value={charge.severity}
              onChange={(e) =>
                updateCharge(index, {
                  severity: e.target.value as ChargeDraft["severity"],
                })
              }
            >
              <option value="infraction">Infraction</option>
              <option value="misdemeanor">Misdemeanor</option>
              <option value="felony">Felony</option>
            </select>
          </div>
        ))}
      </div>

      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white transition hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-50"
      >
        {busy ? "Importing..." : "Import record"}
      </button>
    </form>
  );
}
