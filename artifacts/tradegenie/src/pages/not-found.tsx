import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { TrendingUp, ArrowLeft } from "lucide-react";

export default function NotFound() {
  const [, setLocation] = useLocation();
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
          <TrendingUp className="w-7 h-7 text-primary" />
        </div>
        <h1 className="text-5xl font-black text-foreground font-mono">404</h1>
        <p className="text-muted-foreground text-sm">This page doesn't exist.</p>
        <Button onClick={() => setLocation("/")} className="gap-2 mt-2">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
}
