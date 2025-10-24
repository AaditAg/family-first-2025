import { Camera } from "lucide-react";
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import PhotoGrid from "@/components/PhotoGrid";
import PhotoUpload from "@/components/PhotoUpload";
import PhotoPreviewDialog from "@/components/PhotoPreviewDialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface Family {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export default function FamilyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [family, setFamily] = useState<Family | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [photoCount, setPhotoCount] = useState(0);
  const [selectedPhoto, setSelectedPhoto] = useState<{ id: string; image_url: string; title: string | null } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    const fetchFamily = async () => {
      if (!id) {
        setError(true);
        setLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("families")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (fetchError || !data) {
        setError(true);
        toast({
          title: "Family Not Found",
          description: "This QR code is not recognized. Please contact your teacher.",
          variant: "destructive",
        });
      } else {
        setFamily(data);
        toast({
          title: "Welcome!",
          description: `${data.name} - Take or upload your family photos`,
        });
      }

      setLoading(false);
    };

    fetchFamily();
  }, [id, toast]);

  useEffect(() => {
    if (!family) return;

    const fetchPhotoCount = async () => {
      const { count } = await supabase
        .from("photos")
        .select("*", { count: "exact", head: true })
        .eq("family_slug", family.slug);
      
      setPhotoCount(count || 0);
    };

    fetchPhotoCount();

    const channel = supabase
      .channel("photo-count-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "photos",
          filter: `family_slug=eq.${family.slug}`,
        },
        () => {
          fetchPhotoCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [family]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/20">
        <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
          <div className="container mx-auto px-4 py-6">
            <div className="flex items-center gap-3 justify-center">
              <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center">
                <Camera className="w-6 h-6 text-primary" />
              </div>
              <h1 className="text-3xl font-bold">Family First - Digital Passport</h1>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <Card className="max-w-2xl mx-auto">
            <CardContent className="py-12 text-center">
              <p className="text-lg">Loading family information...</p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  if (error || !family) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/20">
        <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
          <div className="container mx-auto px-4 py-6">
            <div className="flex items-center gap-3 justify-center">
              <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center">
                <Camera className="w-6 h-6 text-primary" />
              </div>
              <h1 className="text-3xl font-bold">Family First - Digital Passport</h1>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <Card className="max-w-2xl mx-auto">
            <CardContent className="py-12 text-center space-y-4">
              <p className="text-lg text-muted-foreground">
                Family not found. Please check your QR code and try again.
              </p>
              <Button onClick={() => navigate("/")}>
                Go to Home Page
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/20">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3 justify-center">
            <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center">
              <Camera className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-3xl font-bold">Family First - Digital Passport</h1>
          </div>
          <p className="text-center text-muted-foreground mt-2">
            Capture and share your family moments digitally
          </p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{family.name}</CardTitle>
              <CardDescription>
                Take or upload and view your family photos
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Photos uploaded</span>
                  <span className="font-medium">{photoCount}/12</span>
                </div>
                <Progress value={(photoCount / 12) * 100} />
              </div>
              <PhotoUpload
                familySlug={family.slug}
                onPhotoUploaded={() => {}}
              />
            </CardContent>
          </Card>

          <div>
            <h3 className="text-xl font-bold mb-4">Your Photos</h3>
            <PhotoGrid
              familySlug={family.slug}
              isAdmin={false}
              isMainPage={false}
              onPhotoClick={(photo) => {
                setSelectedPhoto(photo);
                setPreviewOpen(true);
              }}
            />
          </div>
        </div>
      </main>

      <PhotoPreviewDialog
        photo={selectedPhoto}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
      />
    </div>
  );
}
