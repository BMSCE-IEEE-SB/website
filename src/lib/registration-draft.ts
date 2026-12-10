// sessionStorage-backed draft for the IEEE Week registration drawer.
// Never stores the payment screenshot. All access is guarded (SSR / blocked storage).

const KEY = "ieee-week-registration-draft-v1";

export interface DraftIdentity {
  fullName: string;
  email: string;
  usn: string;
  phone: string;
  isIeeeMember: boolean;
  ieeeMemberId: string;
}

export interface DraftTeamMember {
  name: string;
  email: string;
  usn: string;
  isIeeeMember: boolean;
  ieeeMemberId: string;
}

export interface DraftEventFields {
  teamName?: string;
  teamSize: string;
  teamMembers: DraftTeamMember[];
}

export interface RegistrationDraft {
  identity: DraftIdentity;
  events: Record<string, DraftEventFields>;
}

export const EMPTY_IDENTITY: DraftIdentity = {
  fullName: "",
  email: "",
  usn: "",
  phone: "",
  isIeeeMember: false,
  ieeeMemberId: "",
};

function emptyDraft(): RegistrationDraft {
  return { identity: { ...EMPTY_IDENTITY }, events: {} };
}

export function loadDraft(): RegistrationDraft {
  if (typeof window === "undefined") return emptyDraft();
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return emptyDraft();
    const parsed = JSON.parse(raw) as Partial<RegistrationDraft> | null;
    if (!parsed || typeof parsed !== "object") return emptyDraft();
    return {
      identity: { ...EMPTY_IDENTITY, ...(parsed.identity ?? {}) },
      events: parsed.events && typeof parsed.events === "object" ? parsed.events : {},
    };
  } catch {
    return emptyDraft();
  }
}

function write(draft: RegistrationDraft) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    /* storage unavailable or full - draft is best-effort */
  }
}

export function saveDraft(identity: DraftIdentity, eventId: string, fields: DraftEventFields) {
  const current = loadDraft();
  write({
    identity,
    events: eventId ? { ...current.events, [eventId]: fields } : current.events,
  });
}

/** Keeps identity (for the next event), drops the per-event team fields. */
export function clearEventDraft(eventId: string) {
  const current = loadDraft();
  const events = { ...current.events };
  delete events[eventId];
  write({ identity: current.identity, events });
}

export function clearDraft() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function hasIdentity(identity: DraftIdentity): boolean {
  return Boolean(
    identity.fullName || identity.email || identity.usn || identity.phone || identity.ieeeMemberId
  );
}
