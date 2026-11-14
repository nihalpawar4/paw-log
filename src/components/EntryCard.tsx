"use client";

import React from "react";
import { motion, Reorder, useDragControls } from "framer-motion";
import { Entry } from "@/types";
import { formatTime } from "@/lib/analytics";
import { format } from "date-fns";
import { Tag, Clock, Timer, Edit3, Trash2, GripVertical, Tv, FileText, Users, AtSign, Hash, Paintbrush, FilePlus2 } from "lucide-react";
import Image from "next/image";

interface EntryCardProps {
  entry: Entry;
  index?: number;
  onEdit?: (entry: Entry) => void;
  onDelete?: (entryId: string) => void;
  compact?: boolean;
  /** Enable drag-to-reorder mode */
  draggable?: boolean;
}

/**
 * A draggable entry card using Framer Motion Reorder.Item
 * when `draggable` is true, or a regular motion.div otherwise.
 */
export default function EntryCard({
  entry,
  index = 0,
  onEdit,
  onDelete,
  compact = false,
  draggable = false,
}: EntryCardProps) {
  const dragControls = useDragControls();

  const content = (
    <div
      className={`
        relative bg-card border border-border rounded-2xl
        transition-all duration-300 ease-out
        hover:border-foreground/15 hover:bg-accent/50
        ${compact ? "p-4" : "p-4 sm:p-6"}
      `}
    >
      {/* Top Row: Date + Time */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {/* Drag handle — only in draggable mode */}
          {draggable && (
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="cursor-grab active:cursor-grabbing touch-none p-0.5 -ml-1 mr-1 text-muted-foreground/30 hover:text-muted-foreground/60 transition-colors"
            >
              <GripVertical className="h-4 w-4" />
            </div>
          )}
          <span className="text-muted-foreground text-xs uppercase tracking-widest">
            {format(entry.date.toDate(), "MMM d")}
          </span>
          <span className="text-border">·</span>
          <span className="text-muted-foreground text-xs">
            {format(entry.date.toDate(), "EEEE")}
          </span>
          {entry.time && (
            <>
              <span className="text-border">·</span>
              <span className="text-muted-foreground text-xs flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {entry.time}
              </span>
            </>
          )}
        </div>

        {/* Actions */}
        {(onEdit || onDelete) && (
          <div className="flex items-center gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            {onEdit && (
              <button
                onClick={() => onEdit(entry)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-all duration-200"
                aria-label="Edit entry"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(entry.id)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
                aria-label="Delete entry"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Team Badge */}
      {entry.teamName && (
        <div className="flex items-center gap-1.5 mb-3">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-foreground/[0.04] border border-border">
            <Users className="h-3 w-3 text-muted-foreground" />
            <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground font-medium">
              {entry.teamName}
            </span>
          </div>
        </div>
      )}

      {/* Duration — big and beautiful */}
      <div className="mb-4">
        <span className="text-2xl sm:text-3xl md:text-4xl font-extralight tracking-tight text-foreground">
          {formatTime(entry.totalSeconds)}
        </span>
      </div>

      {/* Brand or legacy Topic Badge */}
      {(entry.brand || entry.topic) && (
        <div className="flex items-center gap-2 mb-2">
          <Tag className="h-3 w-3 text-muted-foreground" />
          <span className="text-sm text-foreground/70 font-medium">{entry.brand || entry.topic}</span>
        </div>
      )}

      {/* Show Badge */}
      {entry.show && (
        <div className="flex items-center gap-2 mb-2">
          <Tv className="h-3 w-3 text-muted-foreground" />
          <span className="text-sm text-muted-foreground italic">{entry.show}</span>
        </div>
      )}

      {/* Episode Number Badges — supports episodeDetails, episodes array, and legacy single */}
      {(() => {
        if (entry.episodeDetails && entry.episodeDetails.length > 0) {
          return (
            <div className="mb-2 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Hash className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                <div className="flex items-center gap-1 flex-wrap">
                  {entry.episodeDetails.map((ed) => (
                    <span
                      key={ed.episodeNo}
                      className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-foreground/[0.06] border border-border text-xs text-muted-foreground"
                    >
                      Ep {ed.episodeNo}
                    </span>
                  ))}
                </div>
              </div>
              {entry.episodeDetails.some(ed => ed.correction) && (
                <div className="pl-5 space-y-0.5">
                  {entry.episodeDetails.filter(ed => ed.correction).map((ed) => (
                    <p key={ed.episodeNo} className="text-[11px] text-muted-foreground/70">
                      <span className="text-muted-foreground font-medium">Ep {ed.episodeNo}:</span>{" "}
                      {ed.correction}
                    </p>
                  ))}
                </div>
              )}
            </div>
          );
        }
        const eps = entry.episodes && entry.episodes.length > 0
          ? entry.episodes
          : entry.episodeNo
          ? [entry.episodeNo]
          : [];
        if (eps.length === 0) return null;
        return (
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Hash className="h-3 w-3 text-muted-foreground flex-shrink-0" />
            <div className="flex items-center gap-1 flex-wrap">
              {eps.map((ep) => (
                <span
                  key={ep}
                  className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-foreground/[0.06] border border-border text-xs text-muted-foreground"
                >
                  Ep {ep}
                </span>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Mentioned Teammates */}
      {entry.mentionedUsers && entry.mentionedUsers.length > 0 && (
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <AtSign className="h-3 w-3 text-muted-foreground/60 flex-shrink-0" />
          <div className="flex items-center gap-1.5 flex-wrap">
            {entry.mentionedUsers.map((u) => (
              <span
                key={u.userId}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-foreground/[0.04] border border-border text-[11px] text-muted-foreground"
              >
                {u.photoURL ? (
                  <Image
                    src={u.photoURL}
                    alt={u.displayName}
                    width={14}
                    height={14}
                    className="h-3.5 w-3.5 rounded-full"
                  />
                ) : (
                  <span className="h-3.5 w-3.5 rounded-full bg-foreground/[0.08] border border-border inline-flex items-center justify-center text-[8px] font-medium">
                    {u.displayName?.charAt(0)?.toUpperCase()}
                  </span>
                )}
                {u.displayName}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Legacy Description (old entries) */}
      {entry.description && (
        <p className="text-sm text-muted-foreground italic leading-relaxed mb-2">
          &ldquo;{entry.description}&rdquo;
        </p>
      )}

      {/* Bottom Row: Corrections / Creations / Extra Corrections / legacy notes */}
      <div className="flex flex-col gap-1.5 text-xs text-muted-foreground/70 mt-2">
        {entry.corrections && (
          <div className="flex items-center gap-1.5">
            <FileText className="h-3 w-3 flex-shrink-0" />
            <span className="truncate max-w-[250px]">{entry.corrections}</span>
          </div>
        )}
        {entry.creations && (
          <div className="flex items-center gap-1.5">
            <Paintbrush className="h-3 w-3 flex-shrink-0" />
            <span className="truncate max-w-[250px]">{entry.creations}</span>
          </div>
        )}
        {entry.extraCorrections && (
          <div className="flex items-center gap-1.5">
            <FilePlus2 className="h-3 w-3 flex-shrink-0" />
            <span className="truncate max-w-[250px]">{entry.extraCorrections}</span>
          </div>
        )}
        {entry.notes && (
          <div className="flex items-center gap-1.5">
            <FileText className="h-3 w-3 flex-shrink-0" />
            <span className="truncate max-w-[150px]">{entry.notes}</span>
          </div>
        )}
      </div>
    </div>
  );

  if (draggable) {
    return (
      <Reorder.Item
        value={entry}
        dragListener={false}
        dragControls={dragControls}
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        transition={{ duration: 0.35, delay: index * 0.05, ease: "easeOut" }}
        whileDrag={{
          scale: 1.02,
          boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
          zIndex: 50,
        }}
        layout
        className="group relative list-none"
      >
        {content}
      </Reorder.Item>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.35, delay: index * 0.05, ease: "easeOut" }}
      layout
      className="group relative"
    >
      {content}
    </motion.div>
  );
}
