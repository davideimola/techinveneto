// The words of GLOSSARY.md, as types. Nothing here does anything.

export const TOPICS = ["dev", "maker", "design", "dati", "startup", "sicurezza"] as const;
export type Topic = (typeof TOPICS)[number];

export type EventStatus = "listed" | "cancelled" | "hidden";

/** What an Adapter returns: one occurrence, as the Source wrote it. */
export interface RawEvent {
  /** The Source's own id for the entry (an iCal UID, a platform's event id). */
  externalId: string;
  /** Set for one occurrence of a recurring entry, as an ISO instant. */
  recurrenceId?: string;
  title: string;
  start: Date;
  end: Date;
  place?: string;
  url?: string;
  description?: string;
  cancelled: boolean;
  /** A City slug, when the platform knows it (ADR-0003, step 1). */
  city?: string;
  /** The town, when the platform knows it and it is not the City itself. */
  town?: string;
  /** Every public link the platform gives for it, to recognise copies elsewhere (ADR-0008). */
  links?: string[];
}

/** Where an Event was seen: one entry per Source that carries it. */
export interface SourceRef {
  /** `<organizer slug>/<source id>`. */
  source: string;
  externalId: string;
  recurrenceId?: string;
}

/** An Event as it is stored in `content/events/`. */
export interface StoredEvent {
  id: string;
  title: string;
  /** ISO with the Europe/Rome offset. */
  start: string;
  end: string;
  /** The provincial capital whose page lists it, or `online`. */
  city: string;
  /** The municipality, when it is not the capital: *Thiene* for an Event filed under Vicenza. */
  town?: string;
  place?: string;
  url?: string;
  organizer: string;
  /** The Organizer's name, when it has no file in `organizers/` (a Submission's). */
  organizerName?: string;
  topics: Topic[];
  status: EventStatus;
  sources: SourceRef[];
  /** Set on a copy merged into another Event: the id of the one that stays (ADR-0008). */
  duplicateOf?: string;
  description: string;
}

export function sourceKey(ref: SourceRef): string {
  return `${ref.source}|${ref.externalId}|${ref.recurrenceId ?? ""}`;
}
