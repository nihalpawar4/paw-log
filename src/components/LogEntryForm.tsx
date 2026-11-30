"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, Save, Sparkles, X, ChevronDown, Timer, Plus } from "lucide-react";
import { format } from "date-fns";
import { EntryFormData, Entry, MentionedUser, EpisodeDetail } from "@/types";
import { TeamMember } from "@/types/teams";
import { toast } from "sonner";
import Image from "next/image";

/** Predefined brand/platform options */
const BRAND_OPTIONS = [
  "KukuTV",
  "KukuFM",
  "PocketFM",
  "Pratilipi",
  "Mavin",
  "Spotflix",
  "Josh",
  "Moj",
  "Roposo",
  "ShareChat",
  "Ullu",
  "MX Player",
  "Hungama",
  "Hoichoi",
  "Stage",
  "Aha",
  "Nuefliks",
  "Vokal",
  "Audiokitab",
  "Storytel",
];

interface LogEntryFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: EntryFormData) => Promise<void>;
  editEntry?: Entry | null;
  teamId?: string;
  teamName?: string;
  teamMembers?: TeamMember[];
  currentUserId?: string;
}

/**
 * Wrapper that remounts the inner form whenever editEntry changes,
 * avoiding the need for setState-in-effect.
 */
export default function LogEntryForm(props: LogEntryFormProps) {
  const key = props.editEntry ? props.editEntry.id : "new";
  return <LogEntryFormInner key={key} {...props} />;
}

/** Searchable Combobox for Brand selection */
function BrandCombobox({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearch(value);
  }, [value]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open]);

  const filtered = BRAND_OPTIONS.filter((b) =>
    b.toLowerCase().includes((search || "").toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Input
          ref={inputRef}
          placeholder="Select or type brand name"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            onChange(e.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          className="bg-secondary border-border text-foreground h-11 pr-9"
        />
        <button
          type="button"
          onClick={() => {
            setOpen(!open);
            if (!open) inputRef.current?.focus();
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      <AnimatePresence>
        {open && filtered.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 w-full mt-1 max-h-48 overflow-y-auto bg-card border border-border rounded-lg shadow-lg"
          >
            {filtered.map((brand) => (
              <button
                key={brand}
                type="button"
                onClick={() => {
                  onChange(brand);
                  setSearch(brand);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-sm transition-colors duration-150 hover:bg-accent ${
                  value === brand
                    ? "text-foreground font-medium bg-accent/50"
                    : "text-muted-foreground"
                }`}
              >
                {brand}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Helper to get episode details from Entry (supports all legacy formats) */
export function getEntryEpisodeDetails(entry: Entry): EpisodeDetail[] {
  if (entry.episodeDetails && entry.episodeDetails.length > 0) return entry.episodeDetails;
  if (entry.episodes && entry.episodes.length > 0) return entry.episodes.map(ep => ({ episodeNo: ep, durationMinutes: 0, durationSeconds: 0 }));
  if (entry.episodeNo) return [{ episodeNo: entry.episodeNo, durationMinutes: 0, durationSeconds: 0 }];
  return [];
}

/** Helper to get flat episode numbers from Entry */
export function getEntryEpisodes(entry: Entry): number[] {
  return getEntryEpisodeDetails(entry).map(ed => ed.episodeNo);
}

/** Compute total seconds from episode details */
function computeEpisodeTotalSeconds(details: EpisodeDetail[]): number {
  return details.reduce((sum, ed) => sum + (ed.durationMinutes || 0) * 60 + (ed.durationSeconds || 0), 0);
}

/** Multi-Episode input with per-episode duration fields */
function EpisodeWithDuration({
  episodeDetails,
  onChange,
}: {
  episodeDetails: EpisodeDetail[];
  onChange: (details: EpisodeDetail[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open]);

  const episodes = episodeDetails.map(ed => ed.episodeNo);

  const addEpisode = (ep: number) => {
    if (ep >= 1 && ep <= 2000 && !episodes.includes(ep)) {
      const newDetails = [...episodeDetails, { episodeNo: ep, durationMinutes: 0, durationSeconds: 0 }]
        .sort((a, b) => a.episodeNo - b.episodeNo);
      onChange(newDetails);
    }
    setSearch("");
  };

  const removeEpisode = (ep: number) => {
    onChange(episodeDetails.filter((ed) => ed.episodeNo !== ep));
  };

  const updateDuration = (ep: number, field: "durationMinutes" | "durationSeconds", value: string) => {
    const num = value === "" ? 0 : parseInt(value);
    if (isNaN(num) || num < 0) return;
    if (field === "durationSeconds" && num > 59) return;
    onChange(
      episodeDetails.map((ed) =>
        ed.episodeNo === ep ? { ...ed, [field]: num } : ed
      )
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const num = parseInt(search);
      if (!isNaN(num) && num >= 1 && num <= 2000) {
        addEpisode(num);
      }
    }
    if (e.key === "Backspace" && search === "" && episodeDetails.length > 0) {
      removeEpisode(episodeDetails[episodeDetails.length - 1].episodeNo);
    }
  };

  const getSuggestions = (): number[] => {
    const num = parseInt(search);
    if (!search || isNaN(num)) {
      return [1, 2, 3, 4, 5, 10, 20, 50, 100].filter((n) => !episodes.includes(n));
    }
    const suggestions: number[] = [];
    const start = Math.max(1, num - 2);
    const end = Math.min(2000, num + 7);
    for (let i = start; i <= end; i++) {
      if (!episodes.includes(i)) suggestions.push(i);
    }
    return suggestions;
  };

  const suggestions = getSuggestions();
  const epTotalSeconds = computeEpisodeTotalSeconds(episodeDetails);
  const epTotalMin = Math.floor(epTotalSeconds / 60);
  const epTotalSec = epTotalSeconds % 60;

  return (
    <div className="space-y-3">
      {/* Add episodes input */}
      <div ref={containerRef} className="relative">
        <div
          className="flex flex-wrap items-center gap-1.5 min-h-[44px] px-2.5 py-2 bg-secondary border border-border rounded-lg cursor-text"
          onClick={() => inputRef.current?.focus()}
        >
          {episodeDetails.map((ed) => (
            <span
              key={ed.episodeNo}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-foreground/[0.08] border border-border text-xs text-foreground font-medium"
            >
              Ep {ed.episodeNo}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeEpisode(ed.episodeNo);
                }}
                className="text-muted-foreground hover:text-foreground transition-colors ml-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            placeholder={episodeDetails.length === 0 ? "Type episode no. & press Enter" : "Add more..."}
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              if (val === "" || (/^\d+$/.test(val) && parseInt(val) >= 0 && parseInt(val) <= 2000)) {
                setSearch(val);
                if (!open) setOpen(true);
              }
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            className="flex-1 min-w-[120px] bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={() => {
              const num = parseInt(search);
              if (!isNaN(num) && num >= 1 && num <= 2000) {
                addEpisode(num);
              }
              setOpen(!open);
              if (!open) inputRef.current?.focus();
            }}
            className="p-0.5 text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
          >
            <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          </button>
        </div>

        {episodeDetails.length > 0 && (
          <p className="text-[10px] text-muted-foreground/60 mt-1 px-1">
            {episodeDetails.length} episode{episodeDetails.length > 1 ? "s" : ""} selected
          </p>
        )}

        <AnimatePresence>
          {open && suggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="absolute z-50 w-full mt-1 max-h-48 overflow-y-auto bg-card border border-border rounded-lg shadow-lg"
            >
              {suggestions.map((ep) => (
                <button
                  key={ep}
                  type="button"
                  onClick={() => {
                    addEpisode(ep);
                    setOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 text-sm transition-colors duration-150 hover:bg-accent text-muted-foreground"
                >
                  <span className="flex items-center gap-2">
                    <Plus className="h-3 w-3" />
                    Episode {ep}
                  </span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Per-episode duration inputs */}
      <AnimatePresence>
        {episodeDetails.map((ed) => (
          <motion.div
            key={ed.episodeNo}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex gap-2 items-center pl-1">
              <span className="shrink-0 text-[10px] uppercase tracking-widest text-muted-foreground font-medium bg-foreground/[0.06] border border-border px-2 py-1 rounded-md">
                Ep {ed.episodeNo}
              </span>
              <div className="flex items-center gap-1 flex-1">
                <div className="relative w-16">
                  <Input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={ed.durationMinutes || ""}
                    onChange={(e) => updateDuration(ed.episodeNo, "durationMinutes", e.target.value)}
                    className="bg-secondary border-border text-foreground h-8 text-sm text-center pr-7"
                  />
                  <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground">m</span>
                </div>
                <span className="text-muted-foreground text-xs">:</span>
                <div className="relative w-16">
                  <Input
                    type="number"
                    min="0"
                    max="59"
                    placeholder="00"
                    value={ed.durationSeconds || ""}
                    onChange={(e) => updateDuration(ed.episodeNo, "durationSeconds", e.target.value)}
                    className="bg-secondary border-border text-foreground h-8 text-sm text-center pr-7"
                  />
                  <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground">s</span>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Total duration from episodes */}
      {episodeDetails.length > 0 && epTotalSeconds > 0 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-foreground/[0.04] border border-border"
        >
          <Timer className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">
            Total:{" "}
            <span className="text-foreground font-medium">
              {epTotalMin}m {epTotalSec.toString().padStart(2, "0")}s
            </span>
            {epTotalSeconds >= 3600 && (
              <span className="ml-1 text-muted-foreground/70">
                ({(epTotalSeconds / 3600).toFixed(1)} hrs)
              </span>
            )}
          </span>
        </motion.div>
      )}
    </div>
  );
}

function LogEntryFormInner({
  open,
  onClose,
  onSave,
  editEntry,
  teamId,
  teamName,
  teamMembers,
  currentUserId,
}: LogEntryFormProps) {
  const [date, setDate] = useState<Date>(() =>
    editEntry ? editEntry.date.toDate() : new Date()
  );
  const [brand, setBrand] = useState(() => editEntry?.brand || editEntry?.topic || "");
  const [show, setShow] = useState(() => editEntry?.show ?? "");
  const [episodeDetails, setEpisodeDetails] = useState<EpisodeDetail[]>(() =>
    editEntry ? getEntryEpisodeDetails(editEntry) : []
  );
  const [minutes, setMinutes] = useState(() =>
    editEntry
      ? editEntry.minutesCompleted.toString()
      : ""
  );
  const [seconds, setSeconds] = useState(() =>
    editEntry
      ? editEntry.secondsCompleted.toString()
      : ""
  );
  const [corrections, setCorrections] = useState(() => editEntry?.corrections || editEntry?.notes || "");
  const [description, setDescription] = useState(() => editEntry?.description || "");
  const [creations, setCreations] = useState(() => editEntry?.creations || "");
  const [extraCorrections, setExtraCorrections] = useState(() => editEntry?.extraCorrections || "");
  const [mentionedUsers, setMentionedUsers] = useState<MentionedUser[]>(
    () => editEntry?.mentionedUsers || []
  );
  const [saving, setSaving] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Computed total duration — from episodes if present, else manual
  const episodeTotalSecs = computeEpisodeTotalSeconds(episodeDetails);
  const totalSeconds = episodeDetails.length > 0 && episodeTotalSecs > 0
    ? episodeTotalSecs
    : (parseInt(minutes) || 0) * 60 + (parseInt(seconds) || 0);
  const totalMinutesDisplay = Math.floor(totalSeconds / 60);
  const totalSecondsDisplay = totalSeconds % 60;

  // Filter out the current user from taggable members
  const taggableMembers = (teamMembers || []).filter(
    (m) => m.userId !== currentUserId
  );

  const toggleMention = useCallback((member: TeamMember) => {
    setMentionedUsers((prev) => {
      const exists = prev.find((u) => u.userId === member.userId);
      if (exists) {
        return prev.filter((u) => u.userId !== member.userId);
      }
      return [...prev, {
        userId: member.userId,
        displayName: member.displayName,
        photoURL: member.photoURL || undefined,
      }];
    });
  }, []);

  const resetForm = useCallback(() => {
    setDate(new Date());
    setBrand("");
    setShow("");
    setEpisodeDetails([]);
    setMinutes("");
    setSeconds("");
    setCorrections("");
    setDescription("");
    setCreations("");
    setExtraCorrections("");
    setMentionedUsers([]);
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      await onSave({
        date,
        brand: brand.trim(),
        show: show.trim(),
        episodeDetails: episodeDetails.length > 0 ? episodeDetails : undefined,
        minutesCompleted: Math.floor(totalSeconds / 60),
        secondsCompleted: totalSeconds % 60,
        corrections: corrections.trim(),
        description: description.trim(),
        creations: creations.trim(),
        extraCorrections: extraCorrections.trim(),
        ...(teamId ? { teamId, teamName } : {}),
        ...(mentionedUsers.length > 0 ? { mentionedUsers } : {}),
      });
      resetForm();
      onClose();
      toast.success(editEntry ? "Entry updated" : teamId ? `Entry saved for ${teamName} ✨` : "Entry saved to MyRegister ✨");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }, [date, brand, show, episodeDetails, minutes, seconds, corrections, description, creations, extraCorrections, mentionedUsers, onSave, onClose, editEntry, resetForm, teamId, teamName, totalSeconds]);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-[520px] max-h-[90vh] overflow-y-auto bg-card border-border text-foreground p-0">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="p-5 sm:p-8"
        >
          <DialogHeader className="mb-6">
            <DialogTitle className="text-xl sm:text-2xl font-light tracking-tight">
              {editEntry ? "Edit Entry" : "Log Your Work"}
            </DialogTitle>
            <p className="text-sm text-muted-foreground italic mt-1">
              Record your creative flow
            </p>
          </DialogHeader>

          <div className="space-y-5">
            {/* Team Badge */}
            {teamName && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-foreground/[0.04] border border-border">
                <span className="text-sm">👥</span>
                <span className="text-xs text-muted-foreground">
                  Creating entry for <span className="text-foreground font-medium">{teamName}</span>
                </span>
              </div>
            )}

            {/* Tag Teammates */}
            {teamId && taggableMembers.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Tag Teammates
                </label>
                <div className="flex flex-wrap gap-2">
                  {taggableMembers.map((member) => {
                    const isTagged = mentionedUsers.some(
                      (u) => u.userId === member.userId
                    );
                    return (
                      <button
                        key={member.userId}
                        type="button"
                        onClick={() => toggleMention(member)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs transition-all duration-200 border ${
                          isTagged
                            ? "bg-foreground/10 border-foreground/30 text-foreground"
                            : "border-border text-muted-foreground hover:border-foreground/20 hover:bg-foreground/[0.04]"
                        }`}
                      >
                        {member.photoURL ? (
                          <Image
                            src={member.photoURL}
                            alt={member.displayName}
                            width={18}
                            height={18}
                            className="h-[18px] w-[18px] rounded-full ring-1 ring-border"
                          />
                        ) : (
                          <div className="h-[18px] w-[18px] rounded-full bg-foreground/[0.08] border border-border flex items-center justify-center text-[9px] font-medium">
                            {member.displayName?.charAt(0)?.toUpperCase()}
                          </div>
                        )}
                        <span>{member.displayName}</span>
                        {isTagged && <X className="h-3 w-3 ml-0.5" />}
                      </button>
                    );
                  })}
                </div>
                {mentionedUsers.length > 0 && (
                  <p className="text-[10px] text-muted-foreground/60 italic">
                    {mentionedUsers.length} teammate{mentionedUsers.length > 1 ? "s" : ""} tagged
                  </p>
                )}
              </div>
            )}

            {/* Date Picker */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Date
              </label>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger
                  className="w-full flex items-center justify-start text-left font-normal bg-secondary border border-border text-foreground hover:bg-accent h-11 px-3 rounded-lg transition-colors text-sm"
                >
                  <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                  {format(date, "EEE, MMM d, yyyy")}
                </PopoverTrigger>
                <PopoverContent
                  className="w-auto p-0 bg-card border-border"
                  align="start"
                >
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => {
                      if (d) setDate(d);
                      setCalendarOpen(false);
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Brand - Searchable Select */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Brand / Platform
              </label>
              <BrandCombobox value={brand} onChange={setBrand} />
            </div>

            {/* Show */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Show
              </label>
              <Input
                placeholder="Enter show name"
                value={show}
                onChange={(e) => setShow(e.target.value)}
                className="bg-secondary border-border text-foreground h-11"
              />
            </div>

            {/* Episode No. with per-episode duration */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Episode No. & Duration
              </label>
              <EpisodeWithDuration
                episodeDetails={episodeDetails}
                onChange={setEpisodeDetails}
              />
            </div>

            {/* Duration — only when no episodes or episodes have zero duration */}
            {(episodeDetails.length === 0 || computeEpisodeTotalSeconds(episodeDetails) === 0) && (
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Duration
              </label>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <div className="relative">
                    <Input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={minutes}
                      onChange={(e) => setMinutes(e.target.value)}
                      className="bg-secondary border-border text-foreground text-center text-xl sm:text-2xl font-light h-12 sm:h-14 pr-10 sm:pr-12"
                    />
                    <span className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground uppercase tracking-wider">
                      min
                    </span>
                  </div>
                </div>
                <span className="text-xl sm:text-2xl text-border font-light">:</span>
                <div className="flex-1">
                  <div className="relative">
                    <Input
                      type="number"
                      min="0"
                      max="59"
                      placeholder="00"
                      value={seconds}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        if (e.target.value === "" || (val >= 0 && val <= 59)) {
                          setSeconds(e.target.value);
                        }
                      }}
                      className="bg-secondary border-border text-foreground text-center text-xl sm:text-2xl font-light h-12 sm:h-14 pr-10 sm:pr-12"
                    />
                    <span className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground uppercase tracking-wider">
                      sec
                    </span>
                  </div>
                </div>
              </div>

              {/* Total Duration Display */}
              {totalSeconds > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-foreground/[0.04] border border-border"
                >
                  <Timer className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    Total:{" "}
                    <span className="text-foreground font-medium">
                      {totalMinutesDisplay}m {totalSecondsDisplay.toString().padStart(2, "0")}s
                    </span>
                    {totalSeconds >= 3600 && (
                      <span className="ml-1 text-muted-foreground/70">
                        ({(totalSeconds / 3600).toFixed(1)} hrs)
                      </span>
                    )}
                  </span>
                </motion.div>
              )}
            </div>
            )}

            {/* Corrections */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Corrections
              </label>
              <Textarea
                placeholder="General corrections (if any)"
                value={corrections}
                onChange={(e) => setCorrections(e.target.value)}
                className="bg-secondary border-border text-foreground min-h-[70px] resize-none"
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Description
              </label>
              <Textarea
                placeholder="Describe your work..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-secondary border-border text-foreground min-h-[70px] resize-none"
              />
            </div>

            {/* Creations */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Creations
              </label>
              <Textarea
                placeholder="Any creations work done?"
                value={creations}
                onChange={(e) => setCreations(e.target.value)}
                className="bg-secondary border-border text-foreground min-h-[70px] resize-none"
              />
            </div>

            {/* Extra Corrections */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-widest text-muted-foreground">
                Extra Corrections
              </label>
              <Textarea
                placeholder="Any extra corrections?"
                value={extraCorrections}
                onChange={(e) => setExtraCorrections(e.target.value)}
                className="bg-secondary border-border text-foreground min-h-[70px] resize-none"
              />
            </div>

            {/* Save Button */}
            <AnimatePresence>
              <motion.div
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                className="pt-2"
              >
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full h-12 sm:h-13 bg-foreground text-background hover:opacity-90 font-medium text-base tracking-wide transition-all duration-300 rounded-xl"
                >
                  {saving ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{
                        repeat: Infinity,
                        duration: 1,
                        ease: "linear",
                      }}
                    >
                      <Sparkles className="h-5 w-5" />
                    </motion.div>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      {editEntry ? "Update Entry" : "Save to MyRegister"}
                    </>
                  )}
                </Button>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
