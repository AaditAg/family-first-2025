import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Camera, ArrowLeft, Download } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { exportSingleQRToPDF, exportAllQRsToPDF } from "@/lib/pdfExport";

interface Family {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export default function FamilyQRCodes() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [families, setFamilies] = useState<Family[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFamilies();
  }, []);

  const fetchFamilies = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("families")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to fetch families",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    setFamilies(data || []);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/20">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center">
                <Camera className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">Family QR Codes</h1>
                <p className="text-sm text-muted-foreground">
                  Print these QR codes for families to scan and take or upload photos
                </p>
              </div>
            </div>
            <Button variant="outline" onClick={() => navigate("/")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back Home
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-10 space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <CardTitle>How it works</CardTitle>
                <CardDescription>
                  Each QR code contains the family slug. Families scan their code to access their page.
                  Easy access for every family to take or upload their photos.
                </CardDescription>
              </div>
              <Button
                onClick={() => exportAllQRsToPDF(families)}
                disabled={families.length === 0}
              >
                <Download className="w-4 h-4 mr-2" />
                Export All to PDF
              </Button>
            </div>
          </CardHeader>
        </Card>

        {loading ? (
          <div className="text-center py-8">Loading families...</div>
        ) : families.length === 0 ? (
          <div className="text-center py-8">
            No families found. Create one in the admin panel.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {families.map((family) => (
              <Card key={family.id} className="flex flex-col break-inside-avoid">
                <CardHeader>
                  <CardTitle>{family.name}</CardTitle>
                  <CardDescription>Slug: {family.slug}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-4">
                  <QRCodeSVG
                    value={family.id}
                    size={256}
                    className="border-4 border-background p-2"
                    data-qr-id={family.id}
                  />
                  <Button
                    onClick={() => exportSingleQRToPDF(family)}
                    variant="outline"
                    className="w-full"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Export to PDF
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
