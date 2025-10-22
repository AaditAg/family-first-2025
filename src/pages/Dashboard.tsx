import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Camera, ArrowLeft } from "lucide-react";
import PhotoUpload from "@/components/PhotoUpload";
import PhotoGrid from "@/components/PhotoGrid";
import { Progress } from "@/components/ui/progress";

const MAX_PHOTOS = 12;

export default function Dashboard() {
  const navigate = useNavigate();
  const { familySlug } = useParams<{ familySlug?: string }>();
  const slug = familySlug ?? "shared";

  const [photoCount, setPhotoCount] = useState(0);
  const [showCongrats, setShowCongrats] = useState(false);

  useEffect(() => {
    fetchPhotoCount(slug);
  }, [slug]);

  const fetchPhotoCount = async (targetSlug: string) => {
    const { count, error } = await supabase
      .from("photos")
      .select("id", { count: "exact", head: true })
      .eq("family_slug", targetSlug);

    if (!error && typeof count === "number") {
      setPhotoCount(count);
      setShowCongrats(count >= MAX_PHOTOS);
    }
  };

  const handlePhotoUploaded = () => fetchPhotoCount(slug);

  const familyTitle = slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

  const progressValue = Math.min((photoCount / MAX_PHOTOS) * 100, 100);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/20">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center">
                <Camera className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">Family Snap Prints</h1>
                <p className="text-sm text-muted-foreground">
                  Family page: {familyTitle}
                </p>
                <p className="text-sm text-muted-foreground">
                  Photos: {photoCount}/{MAX_PHOTOS}
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate("/")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back Home
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Upload progress</CardTitle>
              <CardDescription>
                Keep adding photos until you reach {MAX_PHOTOS}. Need a shortcut to a
                family page?{" "}
                <button
                  type="button"
                  onClick={() => navigate("/qr")}
                  className="underline text-primary font-medium hover:text-primary/80"
                >
                  View all QR codes
                </button>
                .
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={progressValue} />
              <p className="text-sm text-muted-foreground">
                {photoCount} of {MAX_PHOTOS} photos uploaded.
              </p>
            </CardContent>
          </Card>

          {photoCount < MAX_PHOTOS ? (
            <PhotoUpload
              familySlug={slug}
              onPhotoUploaded={handlePhotoUploaded}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Upload limit reached</CardTitle>
                <CardDescription>
                  You can manage your gallery below or delete a photo to add another.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>

        <PhotoGrid familySlug={slug} isAdmin={false} />
      </main>

      <Dialog open={showCongrats} onOpenChange={setShowCongrats}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl text-center">🎉 Congratulations! 🎉</DialogTitle>
          </DialogHeader>
          <div className="text-center space-y-4 py-6">
            <p className="text-lg">You've uploaded all {MAX_PHOTOS} photos!</p>
            <p className="text-muted-foreground">
              You can now request a print for one of your photos.
            </p>
            <Button onClick={() => setShowCongrats(false)}>
              View My Gallery
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
