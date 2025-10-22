import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import PhotoCard from "./PhotoCard";

interface Photo {
  id: string;
  image_url: string;
  title: string | null;
  created_at: string;
  family_slug: string | null;
}

interface PhotoGridProps {
  familySlug?: string;
  isAdmin: boolean;
}

export default function PhotoGrid({ familySlug, isAdmin }: PhotoGridProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetchPhotos();
  }, [familySlug, isAdmin, refreshKey]);

  const fetchPhotos = async () => {
    let query = supabase.from("photos").select("*").order("created_at", { ascending: false });
    // Always filter by family slug when provided, regardless of admin status
    if (familySlug) {
      query = query.eq("family_slug", familySlug);
    }
    const { data } = await query;
    setPhotos(data || []);
  };

  const handlePhotoDeleted = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4">
      {photos.map((photo) => (
        <PhotoCard
          key={photo.id}
          photo={photo}
          familySlug={familySlug}
          isAdmin={isAdmin}
          onDelete={handlePhotoDeleted}
        />
      ))}
    </div>
  );
}
