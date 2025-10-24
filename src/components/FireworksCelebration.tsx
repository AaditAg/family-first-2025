import { useEffect } from "react";
import fireworksGif from "@/assets/fireworks.gif";

interface FireworksCelebrationProps {
  show: boolean;
  onComplete: () => void;
}

export default function FireworksCelebration({ show, onComplete }: FireworksCelebrationProps) {
  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        onComplete();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 animate-fade-in">
      <div className="relative">
        <img 
          src={fireworksGif} 
          alt="Fireworks celebration" 
          className="w-full max-w-2xl h-auto animate-scale-in"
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
