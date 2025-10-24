import { useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "./ui/button";
import fireworksGif from "@/assets/fireworks.gif";

interface FireworksCelebrationProps {
  show: boolean;
  onComplete: () => void;
}

export default function FireworksCelebration({ show, onComplete }: FireworksCelebrationProps) {
  useEffect(() => {
    console.log("FireworksCelebration - show:", show);
    if (show) {
      console.log("🎆 Fireworks celebration is now showing!");
    }
  }, [show]);

  if (!show) {
    console.log("FireworksCelebration component rendered but not showing (show=false)");
    return null;
  }

  console.log("Rendering fireworks celebration overlay");
  console.log("Fireworks GIF path:", fireworksGif);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 animate-fade-in">
      <div className="relative">
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-4 right-4 z-10 bg-black/50 hover:bg-black/70 text-white"
          onClick={onComplete}
        >
          <X className="h-6 w-6" />
        </Button>
        <img 
          src={fireworksGif} 
          alt="Fireworks celebration" 
          className="w-full max-w-2xl h-auto animate-scale-in"
          onLoad={() => console.log("✅ Fireworks GIF loaded successfully")}
          onError={(e) => {
            console.error("❌ Fireworks GIF failed to load:", e);
            console.error("Attempted to load from:", fireworksGif);
          }}
        />
      </div>
    </div>
  );
}
