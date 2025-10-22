import { Camera, Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import PhotoGrid from "@/components/PhotoGrid";
import PrintRequestsView from "@/components/PrintRequestsView";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { familySlugs } from "@/lib/families";

export default function Index() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [password, setPassword] = useState("");
  const [highlightedPhotoId, setHighlightedPhotoId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handlePhotoClick = (photoId: string) => {
    setHighlightedPhotoId(photoId);
    // Reset highlight after 1.5 seconds (500ms scroll + 1000ms highlight)
    setTimeout(() => {
      setHighlightedPhotoId(null);
    }, 1500);
  };

  useEffect(() => {
    const adminStatus = localStorage.getItem("isAdmin");
    if (adminStatus === "true") {
      setIsAdmin(true);
    }
  }, []);

  const handleLogin = () => {
    if (password === "teacher") {
      localStorage.setItem("isAdmin", "true");
      setIsAdmin(true);
      setShowLoginDialog(false);
      setPassword("");
      toast({
        title: "Success",
        description: "Logged in as teacher",
      });
    } else {
      toast({
        title: "Error",
        description: "Incorrect password",
        variant: "destructive",
      });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("isAdmin");
    setIsAdmin(false);
    toast({
      title: "Logged out",
      description: "You've been logged out",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/20">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1 justify-center">
              <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center">
                <Camera className="w-6 h-6 text-primary" />
              </div>
              <h1 className="text-3xl font-bold">Family Snap Prints</h1>
            </div>
            <Button
              variant={isAdmin ? "default" : "outline"}
              size="sm"
              onClick={() =>
                isAdmin ? handleLogout() : setShowLoginDialog(true)
              }
              className="absolute right-4"
            >
              <Shield className="w-4 h-4 mr-2" />
              {isAdmin ? "Logout" : "Teachers Login"}
            </Button>
          </div>
          <p className="text-center text-muted-foreground mt-2">
            Share your family memories and request prints
          </p>
        </div>
      </header>

      <Dialog open={showLoginDialog} onOpenChange={setShowLoginDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Teachers Login</DialogTitle>
            <DialogDescription>
              Enter the password to access admin features
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                placeholder="Enter password"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleLogin}>Login</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <main className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold mb-4">
            Welcome to Family Snap Prints
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              onClick={() => navigate("/qr")}
            >
              View All QR Codes
            </Button>
            {familySlugs.map((slug) => (
              <Button
                key={slug}
                variant="outline"
                size="lg"
                onClick={() => navigate(`/family/${slug}`)}
              >
                {slug.replace(/-/g, " ").replace(/\b\w/g, (char) =>
                  char.toUpperCase()
                )}
              </Button>
            ))}
          </div>
        </div>
        
        {isAdmin && (
          <div className="mb-8">
            <PrintRequestsView onPhotoClick={handlePhotoClick} />
          </div>
        )}
        
        <PhotoGrid isAdmin={isAdmin} highlightedPhotoId={highlightedPhotoId} isMainPage={true} />
      </main>
    </div>
  );
}
