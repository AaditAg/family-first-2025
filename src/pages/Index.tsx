import { Camera, Shield, Plus, QrCode, Trash2, Download, Filter } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import PhotoGrid from "@/components/PhotoGrid";
import PhotoUpload from "@/components/PhotoUpload";
import PrintRequestsView from "@/components/PrintRequestsView";
import QRScanner from "@/components/QRScanner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { QRCodeSVG } from "qrcode.react";
import { exportSingleQRToPDF, exportAllQRsToPDF } from "@/lib/pdfExport";

interface Family {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export default function Index() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [password, setPassword] = useState("");
  const [highlightedPhotoId, setHighlightedPhotoId] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(true);
  const [selectedFamily, setSelectedFamily] = useState<Family | null>(null);
  const [showCreateFamily, setShowCreateFamily] = useState(false);
  const [newFamilyName, setNewFamilyName] = useState("");
  const [showManageFamilies, setShowManageFamilies] = useState(false);
  const [families, setFamilies] = useState<Family[]>([]);
  const [createdFamilyQR, setCreatedFamilyQR] = useState<Family | null>(null);
  const [loadingFamily, setLoadingFamily] = useState(false);
  const [showOnlyPrintRequested, setShowOnlyPrintRequested] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handlePhotoClick = (photoId: string) => {
    setHighlightedPhotoId(photoId);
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

  useEffect(() => {
    console.log('State changed:', {
      isAdmin,
      showScanner,
      loadingFamily,
      selectedFamily: selectedFamily?.name || null
    });
  }, [isAdmin, showScanner, loadingFamily, selectedFamily]);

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
    setShowScanner(true);
    setSelectedFamily(null);
    toast({
      title: "Logged out",
      description: "You've been logged out",
    });
  };

  const handleScanSuccess = async (decodedText: string) => {
    console.log('=== QR SCAN START ===');
    console.log('QR Code scanned:', decodedText);
    console.log('Current state:', { isAdmin, showScanner, selectedFamily });
    
    setLoadingFamily(true);
    
    // First try to find by ID (UUID format)
    let { data: family, error } = await supabase
      .from("families")
      .select("*")
      .eq("id", decodedText)
      .maybeSingle();

    console.log('Lookup by ID result:', { family, error });

    // If not found by ID, try by slug (backwards compatibility)
    if (!family && !error) {
      console.log('Trying lookup by slug...');
      const result = await supabase
        .from("families")
        .select("*")
        .eq("slug", decodedText)
        .maybeSingle();
      
      family = result.data;
      error = result.error;
      console.log('Lookup by slug result:', { family, error });
    }

    if (error) {
      console.error('Database error:', error);
      setLoadingFamily(false);
      toast({
        title: "Database Error",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    if (!family) {
      console.error('Family not found for:', decodedText);
      setLoadingFamily(false);
      toast({
        title: "Invalid QR Code",
        description: "This QR code is not recognized. Please try again or ask an admin to generate a new code.",
        variant: "destructive",
      });
      return;
    }

    console.log('Family found:', family);
    console.log('Setting selectedFamily and hiding scanner...');
    
    // Update both states together
    setSelectedFamily(family);
    setShowScanner(false);
    setLoadingFamily(false);
    
    console.log('State updates called');
    console.log('=== QR SCAN END ===');
    
    toast({
      title: "Family Found!",
      description: `Welcome ${family.name}`,
    });
  };

  const handleScanDifferent = () => {
    setSelectedFamily(null);
    setShowScanner(true);
  };

  const fetchFamilies = async () => {
    const { data, error } = await supabase
      .from("families")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to fetch families",
        variant: "destructive",
      });
      return;
    }

    setFamilies(data || []);
  };

  const handleCreateFamily = async () => {
    if (!newFamilyName.trim()) {
      toast({
        title: "Error",
        description: "Please enter a family name",
        variant: "destructive",
      });
      return;
    }

    const slug = newFamilyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const { data, error } = await supabase
      .from("families")
      .insert({ name: newFamilyName, slug })
      .select()
      .single();

    if (error) {
      toast({
        title: "Error",
        description: error.message.includes("duplicate")
          ? "A family with this name already exists"
          : "Failed to create family",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Success",
      description: `Created family: ${newFamilyName}`,
    });

    setNewFamilyName("");
    setShowCreateFamily(false);
    setCreatedFamilyQR(data);
  };

  const handleDeleteFamily = async (familyId: string, familyName: string) => {
    if (!confirm(`Are you sure you want to delete ${familyName}? This will also delete all their photos and print requests.`)) {
      return;
    }

    const { error } = await supabase.from("families").delete().eq("id", familyId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete family",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Success",
      description: `Deleted family: ${familyName}`,
    });

    fetchFamilies();
  };

  useEffect(() => {
    if (showManageFamilies) {
      fetchFamilies();
    }
  }, [showManageFamilies]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/20">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1 justify-center">
              <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center">
                <Camera className="w-6 h-6 text-primary" />
              </div>
              <h1 className="text-3xl font-bold">Family First - Digital Passport</h1>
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
            Capture and share your family moments digitally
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

      <Dialog open={showCreateFamily} onOpenChange={setShowCreateFamily}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Family</DialogTitle>
            <DialogDescription>
              Enter the family name to generate a unique QR code
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="familyName">Family Name</Label>
              <Input
                id="familyName"
                value={newFamilyName}
                onChange={(e) => setNewFamilyName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateFamily()}
                placeholder="Enter family name"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleCreateFamily}>Create Family</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!createdFamilyQR} onOpenChange={() => setCreatedFamilyQR(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Family Created Successfully!</DialogTitle>
            <DialogDescription>
              Here's the QR code for {createdFamilyQR?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            {createdFamilyQR && (
              <QRCodeSVG value={`${window.location.origin}/family/${createdFamilyQR.id}`} size={256} />
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setCreatedFamilyQR(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showManageFamilies} onOpenChange={setShowManageFamilies}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Families</DialogTitle>
            <DialogDescription>
              View and manage all family QR codes
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end mb-4">
            <Button
              onClick={() => exportAllQRsToPDF(families)}
              variant="outline"
              disabled={families.length === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              Export All to PDF
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
            {families.map((family) => (
              <Card key={family.id}>
                <CardHeader>
                  <CardTitle className="text-lg">{family.name}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-4">
                  <QRCodeSVG value={`${window.location.origin}/family/${family.id}`} size={200} data-qr-id={family.id} />
                  <div className="flex gap-2 w-full">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => exportSingleQRToPDF(family)}
                      className="flex-1"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export PDF
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteFamily(family.id, family.name)}
                      className="flex-1"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={() => setShowManageFamilies(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <main className="container mx-auto px-4 py-8">
        {isAdmin ? (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-4">Admin Panel</h2>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button size="lg" onClick={() => setShowCreateFamily(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create New Family
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setShowManageFamilies(true)}
                >
                  <QrCode className="mr-2 h-4 w-4" />
                  Manage Families & QR Codes
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => navigate("/qr")}
                >
                  <QrCode className="mr-2 h-4 w-4" />
                  View All QR Codes (Print)
                </Button>
              </div>
            </div>

            <PrintRequestsView onPhotoClick={handlePhotoClick} />

            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">All Photos</h3>
                <Button
                  variant={showOnlyPrintRequested ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowOnlyPrintRequested(!showOnlyPrintRequested)}
                >
                  <Filter className="w-4 h-4 mr-2" />
                  {showOnlyPrintRequested ? "Show All" : "Print Requested Only"}
                </Button>
              </div>
              <PhotoGrid
                isAdmin={isAdmin}
                highlightedPhotoId={highlightedPhotoId}
                isMainPage={true}
                showOnlyPrintRequested={showOnlyPrintRequested}
              />
            </div>
          </div>
        ) : loadingFamily ? (
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-lg">Loading family information...</p>
              </CardContent>
            </Card>
          </div>
        ) : showScanner ? (
          <div className="max-w-2xl mx-auto">
            <QRScanner
              onScanSuccess={handleScanSuccess}
              onClose={() => {}}
            />
          </div>
        ) : selectedFamily ? (
          <div className="max-w-4xl mx-auto space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{selectedFamily.name}</CardTitle>
                <CardDescription>
                  Take or upload and view your family photos
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <PhotoUpload
                  familySlug={selectedFamily.slug}
                  onPhotoUploaded={() => {}}
                />
                <Button
                  variant="outline"
                  onClick={handleScanDifferent}
                  className="w-full"
                >
                  Scan Different Family QR Code
                </Button>
              </CardContent>
            </Card>

            <div>
              <h3 className="text-xl font-bold mb-4">Your Photos</h3>
              <PhotoGrid
                familySlug={selectedFamily.slug}
                isAdmin={false}
                isMainPage={false}
              />
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-lg text-muted-foreground">
                  Something went wrong. Please refresh the page.
                </p>
                <Button 
                  className="mt-4" 
                  onClick={() => {
                    setShowScanner(true);
                    setSelectedFamily(null);
                  }}
                >
                  Restart Scanner
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
