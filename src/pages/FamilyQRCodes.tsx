import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { familySlugs } from "@/lib/families";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Camera, ArrowLeft } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

const toTitleCase = (slug: string) =>
  slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

export default function FamilyQRCodes() {
  const navigate = useNavigate();
  const codes = useMemo(
    () =>
      familySlugs.map((slug) => ({
        slug,
        label: toTitleCase(slug),
      })),
    []
  );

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
                  Scan or tap a QR to jump straight to your family&apos;s upload page.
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
            <CardTitle>How it works</CardTitle>
            <CardDescription>
              QR codes simply open the matching family gallery. Uploading no longer
              requires verification—just visit your page and start adding photos.
            </CardDescription>
          </CardHeader>
        </Card>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {codes.map(({ slug, label }) => (
            <Card key={slug} className="flex flex-col">
              <CardHeader>
                <CardTitle>{label}</CardTitle>
                <CardDescription>
                  QR value: <span className="font-medium">{slug}</span>
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-4">
                <QRCodeSVG value={`${window.location.origin}/family/${slug}`} size={180} />
                <Button variant="secondary" onClick={() => navigate(`/family/${slug}`)}>
                  Go to {label} uploads
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
