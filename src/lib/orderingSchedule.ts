import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export type DayKey = "sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat";

export interface DaySchedule {
  enabled: boolean;
  startTime: string; // "HH:MM" 24-hour IST
  endTime: string; // "HH:MM" 24-hour IST
}

export interface OrderingScheduleConfig {
  isPaused: boolean;
  pauseNote: string;
  days: Record<DayKey, DaySchedule>;
}

export const DAY_META: { key: DayKey; label: string; short: string }[] = [
  { key: "sun", label: "Sunday", short: "Sun" },
  { key: "mon", label: "Monday", short: "Mon" },
  { key: "tue", label: "Tuesday", short: "Tue" },
  { key: "wed", label: "Wednesday", short: "Wed" },
  { key: "thu", label: "Thursday", short: "Thu" },
  { key: "fri", label: "Friday", short: "Fri" },
  { key: "sat", label: "Saturday", short: "Sat" },
];

export const DEFAULT_ORDERING_SCHEDULE: OrderingScheduleConfig = {
  isPaused: false,
  pauseNote: "",
  days: {
    sun: { enabled: true, startTime: "08:00", endTime: "22:00" },
    mon: { enabled: true, startTime: "08:00", endTime: "22:00" },
    tue: { enabled: true, startTime: "08:00", endTime: "22:00" },
    wed: { enabled: true, startTime: "08:00", endTime: "22:00" },
    thu: { enabled: true, startTime: "08:00", endTime: "22:00" },
    fri: { enabled: true, startTime: "08:00", endTime: "22:00" },
    sat: { enabled: true, startTime: "08:00", endTime: "22:00" },
  },
};

const CONFIG_BUCKET = "app-config";
const CONFIG_PATH = "ordering-schedule.json";
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(hhmm: string): number | null {
  const match = TIME_REGEX.exec(hhmm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatTime12h(hhmm: string): string {
  const mins = parseTimeToMinutes(hhmm);
  if (mins === null) return hhmm;
  const hour24 = Math.floor(mins / 60);
  const minute = mins % 60;
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const minStr = minute === 0 ? "" : `:${String(minute).padStart(2, "0")}`;
  return `${hour12}${minStr} ${suffix}`;
}

export function validateOrderingSchedule(
  raw: unknown
): { ok: true; config: OrderingScheduleConfig } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid schedule payload." };
  }
  const obj = raw as Record<string, unknown>;
  const isPaused = Boolean(obj.isPaused);
  const pauseNote =
    typeof obj.pauseNote === "string" ? obj.pauseNote.trim().slice(0, 240) : "";

  const rawDays = obj.days as Record<string, unknown> | undefined;
  if (!rawDays || typeof rawDays !== "object") {
    return { ok: false, error: "Missing days configuration." };
  }

  const normalizedDays = {} as Record<DayKey, DaySchedule>;
  for (const { key, label } of DAY_META) {
    const entry = rawDays[key] as Record<string, unknown> | undefined;
    if (!entry || typeof entry !== "object") {
      return { ok: false, error: `Missing schedule for ${label}.` };
    }
    const enabled = Boolean(entry.enabled);
    const startTime =
      typeof entry.startTime === "string" ? entry.startTime.trim() : "08:00";
    const endTime =
      typeof entry.endTime === "string" ? entry.endTime.trim() : "22:00";

    const startMins = parseTimeToMinutes(startTime);
    const endMins = parseTimeToMinutes(endTime);
    if (startMins === null || endMins === null) {
      return { ok: false, error: `Invalid time format for ${label}.` };
    }
    if (enabled && startMins >= endMins) {
      return {
        ok: false,
        error: `${label}: opening time must be earlier than closing time.`,
      };
    }

    normalizedDays[key] = { enabled, startTime, endTime };
  }

  return {
    ok: true,
    config: { isPaused, pauseNote, days: normalizedDays },
  };
}

function getIstWeekdayAndMinutes(now: Date): {
  dayKey: DayKey;
  dayLabel: string;
  currentMinutes: number;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const weekdayPart = (
    parts.find((p) => p.type === "weekday")?.value ?? "sun"
  ).toLowerCase();
  const hourNum = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const minNum = Number(parts.find((p) => p.type === "minute")?.value ?? 0);

  const dayMap: Record<string, { key: DayKey; label: string }> = {
    sun: { key: "sun", label: "Sunday" },
    mon: { key: "mon", label: "Monday" },
    tue: { key: "tue", label: "Tuesday" },
    wed: { key: "wed", label: "Wednesday" },
    thu: { key: "thu", label: "Thursday" },
    fri: { key: "fri", label: "Friday" },
    sat: { key: "sat", label: "Saturday" },
  };
  const resolved = dayMap[weekdayPart.slice(0, 3)] ?? dayMap.sun;

  return {
    dayKey: resolved.key,
    dayLabel: resolved.label,
    currentMinutes: hourNum * 60 + minNum,
  };
}

export function evaluateOrderingSchedule(
  config: OrderingScheduleConfig,
  now: Date = new Date()
): {
  isOpen: boolean;
  hoursLabel: string;
  message: string;
} {
  const { dayKey, dayLabel, currentMinutes } = getIstWeekdayAndMinutes(now);
  const todaySchedule = config.days[dayKey];
  const openDays = DAY_META.filter((d) => config.days[d.key].enabled);

  const todayWindow = todaySchedule.enabled
    ? `${formatTime12h(todaySchedule.startTime)} – ${formatTime12h(
        todaySchedule.endTime
      )}`
    : "Closed today";

  const hoursLabel =
    openDays.length === 7
      ? `${todayWindow} (IST)`
      : openDays.length === 0
      ? "Currently closed"
      : `${dayLabel}: ${todayWindow} (${openDays
          .map((d) => d.short)
          .join(", ")})`;

  if (config.isPaused) {
    return {
      isOpen: false,
      hoursLabel: "Paused by Admin",
      message:
        config.pauseNote ||
        "MuscleBuddy is currently paused and not accepting new orders. Please check back soon.",
    };
  }

  if (!todaySchedule.enabled) {
    const nextOpenText =
      openDays.length > 0
        ? `Open on ${openDays.map((d) => d.label).join(", ")}.`
        : "Ordering is currently closed.";
    return {
      isOpen: false,
      hoursLabel,
      message: `Orders are closed on ${dayLabel}. ${nextOpenText}`,
    };
  }

  const startMins = parseTimeToMinutes(todaySchedule.startTime) ?? 8 * 60;
  const endMins = parseTimeToMinutes(todaySchedule.endTime) ?? 22 * 60;
  const isOpen = currentMinutes >= startMins && currentMinutes < endMins;

  return {
    isOpen,
    hoursLabel,
    message: isOpen
      ? `Ordering is open today (${todayWindow} IST).`
      : `Orders on ${dayLabel} are accepted from ${formatTime12h(
          todaySchedule.startTime
        )} to ${formatTime12h(todaySchedule.endTime)} (IST).`,
  };
}

export async function getOrderingScheduleConfig(): Promise<OrderingScheduleConfig> {
  const admin = getSupabaseAdmin();
  if (!admin) return DEFAULT_ORDERING_SCHEDULE;

  try {
    const { data, error } = await admin.storage
      .from(CONFIG_BUCKET)
      .download(CONFIG_PATH);

    if (error || !data) {
      return DEFAULT_ORDERING_SCHEDULE;
    }

    const text = await data.text();
    const parsed = JSON.parse(text) as unknown;
    const validated = validateOrderingSchedule(parsed);
    return validated.ok ? validated.config : DEFAULT_ORDERING_SCHEDULE;
  } catch {
    return DEFAULT_ORDERING_SCHEDULE;
  }
}

export async function saveOrderingScheduleConfig(
  config: OrderingScheduleConfig
): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return { ok: false, error: "Server database is not configured." };
  }

  // Ensure private app-config bucket exists
  const { data: buckets } = await admin.storage.listBuckets();
  const hasBucket = (buckets ?? []).some((b) => b.name === CONFIG_BUCKET);
  if (!hasBucket) {
    const { error: bucketErr } = await admin.storage.createBucket(
      CONFIG_BUCKET,
      {
        public: false,
      }
    );
    if (bucketErr && !bucketErr.message.toLowerCase().includes("already")) {
      return { ok: false, error: bucketErr.message };
    }
  }

  const payload = JSON.stringify(config, null, 2);
  const { error: uploadErr } = await admin.storage
    .from(CONFIG_BUCKET)
    .upload(CONFIG_PATH, new Blob([payload], { type: "application/json" }), {
      upsert: true,
      contentType: "application/json",
    });

  if (uploadErr) {
    return { ok: false, error: uploadErr.message };
  }

  return { ok: true };
}
