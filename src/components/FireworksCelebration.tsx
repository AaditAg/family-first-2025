import { useEffect } from "react";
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
      const timer = setTimeout(() => {
        console.log("Fireworks celebration completed");
        onComplete();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  if (!show) {
    console.log("FireworksCelebration component rendered but not showing (show=false)");
    return null;
  }

  console.log("Rendering fireworks celebration overlay");
  console.log("Fireworks GIF path:", fireworksGif);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 animate-fade-in pointer-events-auto">
      <div className="relative">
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
        <div className="absolute inset-0 flex items-center justify-center">
          <h2 className="text-4xl md:text-6xl font-bold text-white text-center drop-shadow-2xl animate-scale-in">
            🎉 All 12 Photos Complete! 🎉
          </h2>
        </div>
      </div>
    </div>
  );
}
