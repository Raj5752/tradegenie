import { Button } from "@/components/ui/button";
import { getLanguageLabel, type AILanguage } from "@/lib/language";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

const OPTIONS: AILanguage[] = ["en", "hi", "bn", "ta", "te", "mr", "gu"];

export function LanguageSelector({ value, onChange }: { value: AILanguage; onChange: (value: AILanguage) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <Button variant="outline" size="sm" onClick={() => setOpen((v) => !v)} className="gap-1.5">
        {getLanguageLabel(value)}
        <ChevronDown className="w-4 h-4" />
      </Button>
      {open && (
        <div className="absolute right-0 mt-2 w-48 rounded-lg border border-card-border bg-card shadow-lg z-50 overflow-hidden">
          {OPTIONS.map((option) => (
            <button
              key={option}
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors"
            >
              {getLanguageLabel(option)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
