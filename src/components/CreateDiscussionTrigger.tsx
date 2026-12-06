"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import {
  CreateDiscussionWizard,
  type SelectedDiscussionMedia,
} from "./CreateDiscussionWizard";

interface CreateDiscussionTriggerProps {
  creatorName: string;
  hotSongs: SelectedDiscussionMedia[];
  hotFilms: SelectedDiscussionMedia[];
}

export function CreateDiscussionTrigger({
  creatorName,
  hotSongs,
  hotFilms,
}: CreateDiscussionTriggerProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-[20px] bg-[#5B8C5A] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#4c794b] transition-colors shrink-0"
      >
        <Plus className="w-4 h-4" />
        <span>Tạo thảo luận</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-stretch md:items-center justify-center bg-black/45 backdrop-blur-xs md:p-6 overflow-y-auto"
        >
          {/* Full page on mobile, large modal on desktop */}
          <div className="w-full md:max-w-3xl min-h-screen md:min-h-0 md:max-h-[90vh] overflow-y-auto md:rounded-[20px] shadow-2xl">
            <CreateDiscussionWizard
              creatorName={creatorName}
              hotSongs={hotSongs}
              hotFilms={hotFilms}
              onClose={() => setOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}
