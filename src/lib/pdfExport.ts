import jsPDF from "jspdf";

interface Family {
  id: string;
  name: string;
  slug: string;
}

export const exportSingleQRToPDF = (family: Family) => {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // Add title
  pdf.setFontSize(20);
  pdf.text("Family QR Code", 105, 20, { align: "center" });

  // Add family name
  pdf.setFontSize(16);
  pdf.text(family.name, 105, 35, { align: "center" });

  // Generate QR code URL
  const qrCodeUrl = `${window.location.origin}/family/${family.id}`;
  
  // Get the QR code SVG element
  const qrElement = document.querySelector(`[data-qr-id="${family.id}"]`);
  if (qrElement) {
    const svgData = new XMLSerializer().serializeToString(qrElement);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const imgData = canvas.toDataURL("image/png");

      // Add QR code to PDF (centered)
      const qrSize = 100; // 100mm square
      const xPos = (210 - qrSize) / 2; // Center on A4 width (210mm)
      pdf.addImage(imgData, "PNG", xPos, 45, qrSize, qrSize);

      // Add instructions
      pdf.setFontSize(12);
      pdf.text("Instructions:", 20, 170);
      pdf.setFontSize(10);
      pdf.text("1. Scan this QR code with your phone camera", 25, 180);
      pdf.text("2. Take or upload photos from your device", 25, 188);
      pdf.text("3. Request prints of your favorite photos", 25, 196);
      
      // Add URL at bottom
      pdf.setFontSize(8);
      pdf.text(`Direct link: ${qrCodeUrl}`, 105, 280, { align: "center" });

      // Save the PDF
      pdf.save(`${family.name.replace(/[^a-z0-9]/gi, "_")}_QR_Code.pdf`);
    };

    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  }
};

export const exportAllQRsToPDF = async (families: Family[]) => {
  if (families.length === 0) {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });
    pdf.text("No families found", 105, 105, { align: "center" });
    pdf.save("All_Family_QR_Codes.pdf");
    return;
  }

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const qrCodesPerPage = 2;

  // Process all QR codes and wait for images to load
  const processQRCode = (family: Family, index: number): Promise<string | null> => {
    return new Promise((resolve) => {
      const qrElement = document.querySelector(`[data-qr-id="${family.id}"]`);
      if (!qrElement) {
        resolve(null);
        return;
      }

      const svgData = new XMLSerializer().serializeToString(qrElement);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const img = new Image();

      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);
        const imgData = canvas.toDataURL("image/png");
        resolve(imgData);
      };

      img.onerror = () => resolve(null);
      img.src = "data:image/svg+xml;base64," + btoa(svgData);
    });
  };

  // Load all QR codes
  const imagePromises = families.map((family, index) => 
    processQRCode(family, index)
  );

  const images = await Promise.all(imagePromises);

  // Now add all content to PDF
  let currentPage = 0;

  families.forEach((family, index) => {
    const pageIndex = Math.floor(index / qrCodesPerPage);
    const positionOnPage = index % qrCodesPerPage;

    // Add new page if needed
    if (pageIndex > currentPage) {
      pdf.addPage();
      currentPage = pageIndex;
    }

    // Calculate position
    const yOffset = positionOnPage * 140 + 20;

    // Add family name
    pdf.setFontSize(16);
    pdf.text(family.name, 105, yOffset, { align: "center" });

    // Add QR code image if loaded
    const imgData = images[index];
    if (imgData) {
      const qrSize = 80;
      const xPos = (210 - qrSize) / 2;
      pdf.addImage(imgData, "PNG", xPos, yOffset + 10, qrSize, qrSize);
    }
  });

  // Save the PDF
  pdf.save("All_Family_QR_Codes.pdf");
};
