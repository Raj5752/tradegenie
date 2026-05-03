import { useEffect, useState } from "react";
import { useLogout } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { applyTheme, getStoredTheme, type AppTheme } from "@/lib/theme";
import { X, Upload, LogOut } from "lucide-react";

export function SettingsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const logout = useLogout();
  const [theme, setTheme] = useState<AppTheme>("dark");
  const [avatar, setAvatar] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTheme(getStoredTheme());
      setAvatar(localStorage.getItem("tradegenie_avatar"));
    }
  }, [open]);

  function handleTheme(next: AppTheme) {
    setTheme(next);
    applyTheme(next);
  }

  function handleAvatarUpload(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result ?? "");
      setAvatar(value);
      localStorage.setItem("tradegenie_avatar", value);
    };
    reader.readAsDataURL(file);
  }

  function handleLogout() {
    logout.mutate(undefined, {
      onSuccess: () => {
        localStorage.removeItem("tradegenie_token");
        onClose();
        window.location.href = "/login";
      },
    });
  }

  return (
    <div className={cn("fixed inset-0 z-[60]", open ? "pointer-events-auto" : "pointer-events-none")}> 
      <div className={cn("absolute inset-0 bg-black/50 transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={onClose} />
      <aside className={cn("absolute right-0 top-0 h-full w-[86vw] max-w-sm bg-background border-l border-border shadow-2xl transition-transform duration-300", open ? "translate-x-0" : "translate-x-full") }>
        <div className="flex items-center justify-between px-4 py-4 border-b border-border">
          <div>
            <div className="font-semibold text-foreground">Settings</div>
            <div className="text-xs text-muted-foreground">Personalize your app</div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-4 space-y-6 overflow-y-auto h-[calc(100%-64px)]">
          <section className="space-y-3">
            <div className="text-sm font-semibold text-foreground">Profile Picture</div>
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-full overflow-hidden bg-muted border border-border flex items-center justify-center">
                {avatar ? <img src={avatar} alt="Avatar" className="w-full h-full object-cover" /> : <Upload className="w-5 h-5 text-muted-foreground" />}
              </div>
              <label className="inline-flex items-center gap-2 text-sm px-3 py-2 rounded-lg border border-border cursor-pointer hover:bg-muted transition-colors">
                <Upload className="w-4 h-4" />
                Upload image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleAvatarUpload(e.target.files?.[0] ?? null)} />
              </label>
            </div>
          </section>

          <section className="space-y-3">
            <div className="text-sm font-semibold text-foreground">Theme</div>
            <div className="grid grid-cols-2 gap-2">
              {(["dark", "light", "green", "blue"] as AppTheme[]).map((item) => (
                <button
                  key={item}
                  onClick={() => handleTheme(item)}
                  className={cn("px-3 py-2 rounded-lg border text-sm capitalize transition-colors", theme === item ? "border-primary bg-primary/10 text-foreground" : "border-border hover:bg-muted")}
                >
                  {item}
                </button>
              ))}
            </div>
          </section>

          <div className="pt-4 mt-auto">
            <Button variant="destructive" className="w-full gap-2" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}
