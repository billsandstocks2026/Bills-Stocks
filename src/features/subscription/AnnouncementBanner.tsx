import React, { useEffect, useState } from 'react';
import { Megaphone, X } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const AnnouncementBanner: React.FC = () => {
  const [announcement, setAnnouncement] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem('bs_access_token');
    if (!token) return;
    fetch(`${API_BASE}/announcements/active`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.announcements?.[0]) setAnnouncement(d.announcements[0]);
      })
      .catch(() => {});
  }, []);

  if (!announcement) return null;

  return (
    <div className="bg-indigo-50 border-b border-indigo-200 text-indigo-900 px-4 py-1.5 text-xs flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <Megaphone size={14} className="text-indigo-600 shrink-0" />
        <span>
          <strong>{announcement.title}:</strong> {announcement.message}
        </span>
      </div>
      <button type="button" onClick={() => setAnnouncement(null)} aria-label="Close announcement">
        <X size={14} />
      </button>
    </div>
  );
};
