"use client";

import { useEffect, useState } from "react";

import { ListingStatusBadge } from "@/components/listings/ListingStatusBadge";
import { ContentCard } from "@/components/layout/ContentCard";
import { cn } from "@/lib/cn";
import {
  LISTING_KIND_LABEL,
  LISTING_KINDS,
  LISTING_STATUSES,
  LISTING_STATUS_LABEL,
  type Listing,
  type ListingKind,
  type ListingStatus,
} from "@/lib/listings";

type ListingFormState = {
  kind: ListingKind;
  name: string;
  location: string;
  price: string;
  status: ListingStatus;
  summary: string;
  description: string;
  imageUrl: string;
  sortOrder: string;
};

const EMPTY_FORM: ListingFormState = {
  kind: "real_estate",
  name: "",
  location: "",
  price: "",
  status: "available",
  summary: "",
  description: "",
  imageUrl: "",
  sortOrder: "0",
};

export function ListingsManager() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ListingFormState>(EMPTY_FORM);

  const inputClass =
    "w-full rounded-xl border border-border bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/30";

  async function loadListings() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/listings", {
        credentials: "include",
      });
      const data = (await response.json().catch(() => ({}))) as {
        listings?: Listing[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to load listings.");
      }
      setListings(data.listings ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load listings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadListings();
  }, []);

  function updateField<K extends keyof ListingFormState>(
    key: K,
    value: ListingFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startEdit(listing: Listing) {
    setEditingId(listing.id);
    setForm({
      kind: listing.kind,
      name: listing.name,
      location: listing.location ?? "",
      price: listing.price ?? "",
      status: listing.status,
      summary: listing.summary,
      description: listing.description,
      imageUrl: listing.imageUrl ?? "",
      sortOrder: String(listing.sortOrder),
    });
    setSaved(false);
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  function toPayload(state: ListingFormState) {
    return {
      kind: state.kind,
      name: state.name,
      location: state.location,
      price: state.price,
      status: state.status,
      summary: state.summary,
      description: state.description,
      imageUrl: state.imageUrl,
      sortOrder: state.sortOrder,
    };
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/admin/listings", {
        method: editingId ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingId ? { id: editingId, ...toPayload(form) } : toPayload(form),
        ),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to save listing.");
      }

      cancelEdit();
      setSaved(true);
      await loadListings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save listing.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(listing: Listing) {
    setError(null);
    try {
      const response = await fetch("/api/admin/listings", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: listing.id,
          kind: listing.kind,
          name: listing.name,
          location: listing.location ?? "",
          price: listing.price ?? "",
          status: listing.status === "available" ? "unavailable" : "available",
          summary: listing.summary,
          description: listing.description,
          imageUrl: listing.imageUrl ?? "",
          sortOrder: listing.sortOrder,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to update availability.");
      }
      await loadListings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update availability.");
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this listing?")) return;
    setError(null);
    try {
      const response = await fetch(`/api/admin/listings?id=${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to delete listing.");
      }
      if (editingId === id) cancelEdit();
      await loadListings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete listing.");
    }
  }

  return (
    <div className="mt-8 space-y-8">
      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
          Listing saved.
        </p>
      ) : null}

      <ContentCard>
        <h2 className="text-lg font-semibold text-white">
          {editingId ? "Edit listing" : "Add listing"}
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          Properties and businesses appear on the public City listings pages.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-zinc-300">Type</span>
              <select
                value={form.kind}
                onChange={(event) =>
                  updateField("kind", event.target.value as ListingKind)
                }
                className={cn("mt-1", inputClass)}
              >
                {LISTING_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {LISTING_KIND_LABEL[kind]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-medium text-zinc-300">Availability</span>
              <select
                value={form.status}
                onChange={(event) =>
                  updateField("status", event.target.value as ListingStatus)
                }
                className={cn("mt-1", inputClass)}
              >
                {LISTING_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {LISTING_STATUS_LABEL[status]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-zinc-300">Name</span>
            <input
              required
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              className={cn("mt-1", inputClass)}
              placeholder="Vinewood Hills villa"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-zinc-300">Location</span>
              <input
                value={form.location}
                onChange={(event) => updateField("location", event.target.value)}
                className={cn("mt-1", inputClass)}
                placeholder="Vespucci Canals"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-zinc-300">Price</span>
              <input
                value={form.price}
                onChange={(event) => updateField("price", event.target.value)}
                className={cn("mt-1", inputClass)}
                placeholder="$450,000 or Contact staff"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-zinc-300">Summary</span>
            <input
              required
              value={form.summary}
              onChange={(event) => updateField("summary", event.target.value)}
              className={cn("mt-1", inputClass)}
              placeholder="Short card text shown in the list."
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-zinc-300">Description</span>
            <textarea
              rows={4}
              value={form.description}
              onChange={(event) => updateField("description", event.target.value)}
              className={cn("mt-1 resize-y", inputClass)}
              placeholder="Details shown after someone clicks the listing."
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-zinc-300">Image URL</span>
              <input
                value={form.imageUrl}
                onChange={(event) => updateField("imageUrl", event.target.value)}
                className={cn("mt-1", inputClass)}
                placeholder="https://..."
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-zinc-300">Sort order</span>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(event) => updateField("sortOrder", event.target.value)}
                className={cn("mt-1", inputClass)}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className={cn(
                "rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500",
                saving && "cursor-not-allowed opacity-60",
              )}
            >
              {saving ? "Saving..." : editingId ? "Save changes" : "Add listing"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/[0.04]"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </ContentCard>

      <section>
        <h2 className="text-lg font-semibold text-white">All listings</h2>
        {loading ? (
          <p className="mt-4 text-sm text-zinc-500">Loading...</p>
        ) : listings.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No listings yet.</p>
        ) : (
          <div className="mt-4 grid gap-4">
            {listings.map((listing) => (
              <ContentCard key={listing.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-violet-400">
                      {LISTING_KIND_LABEL[listing.kind]}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-white">
                        {listing.name}
                      </h3>
                      <ListingStatusBadge status={listing.status} />
                    </div>
                    <p className="mt-2 text-sm text-zinc-400">{listing.summary}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleStatus(listing)}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.04]"
                    >
                      Mark{" "}
                      {listing.status === "available"
                        ? "unavailable"
                        : "available"}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(listing)}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.04]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(listing.id)}
                      className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/10"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </ContentCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
