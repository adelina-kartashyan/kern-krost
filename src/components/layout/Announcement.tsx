"use client";

import { useState } from "react";
import { cx } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Bell } from "@/components/ui/icons";
import styles from "./Announcement.module.css";

/** The bakery's notice from Bakery view → Content → Announcement (e.g. holiday hours). */
export function Announcement() {
  const { admin } = useStore();
  const { text, on } = admin.announcement;
  const [closed, setClosed] = useState<string | null>(null);
  if (!on || !text.trim() || closed === text) return null;
  return <AnnouncementBar text={text} onClose={() => setClosed(text)} />;
}

/** The bar itself, also used as the live preview in the admin. */
export function AnnouncementBar({ text, onClose, preview }: { text: string; onClose?: () => void; preview?: boolean }) {
  return (
    <div className={cx(styles.bar, preview && styles.preview)} role={preview ? undefined : "status"}>
      <div className={styles.inner}>
        <Bell size={18} className={styles.icon} />
        <p className={cx(styles.text, "t-label-md")}>{text}</p>
        {onClose && (
          <button type="button" className={styles.close} aria-label="Dismiss notice" onClick={onClose}>
            ×
          </button>
        )}
      </div>
    </div>
  );
}
