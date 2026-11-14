import { Timestamp } from "firebase/firestore";

/** A mentioned/tagged teammate */
export interface MentionedUser {
  userId: string;
  displayName: string;
  photoURL?: string;
}

/** Per-episode correction detail */
export interface EpisodeDetail {
  episodeNo: number;
  correction: string;
}

/** Firestore entry document shape */
export interface Entry {
  id: string;
  userId: string;
  date: Timestamp;
  // New fields
  time?: string; // e.g. "14:30" or "2:30 PM" (legacy, no longer collected)
  brand?: string;
  show?: string;
  episodeNo?: number; // Legacy single episode (old entries)
  episodes?: number[]; // Legacy multi-episode (old entries without per-ep corrections)
  episodeDetails?: EpisodeDetail[]; // Episodes with per-episode corrections
  minutesCompleted: number;
  secondsCompleted: number;
  totalSeconds: number; // auto-calculated: minutes * 60 + seconds
  corrections?: string;
  creations?: string; // Creations work done
  extraCorrections?: string; // Extra corrections if any
  // Team entry fields
  teamId?: string; // if set, this entry belongs to a team
  teamName?: string;
  mentionedUsers?: MentionedUser[]; // tagged teammates
  // Legacy fields (old entries still have these in Firestore)
  topic?: string;
  description?: string;
  timeGiven?: string;
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/** Shape used when creating a new entry (before Firestore auto-ids) */
export interface EntryFormData {
  date: Date;
  brand: string;
  show: string;
  episodeDetails?: EpisodeDetail[]; // Episodes with per-episode corrections
  minutesCompleted: number;
  secondsCompleted: number;
  corrections: string;
  creations: string; // Creations work done
  extraCorrections: string; // Extra corrections if any
  teamId?: string;
  teamName?: string;
  mentionedUsers?: MentionedUser[];
}

/** User profile from Firebase Auth */
export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

/** User settings/goals stored in Firestore */
export interface UserSettings {
  dailyGoalMinutes: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/** Analytics summary shape */
export interface AnalyticsSummary {
  totalMinutesMonth: number;
  totalMinutesAllTime: number;
  averageDailyMinutes: number;
  topBrands: { brand: string; count: number; totalMinutes: number }[];
  totalEntries: number;
  currentStreak: number;
  longestStreak: number;
  personalBestSeconds: number;
}

/** Export range presets */
export type ExportRange = "last30" | "thisMonth" | "allTime" | "custom";
