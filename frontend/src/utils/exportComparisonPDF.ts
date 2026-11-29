
import { jsPDF } from "jspdf";
import type {
  DesignVersion,
  DesignPayload,
} from "../services/api";

type ComparisonImages = {
  firstImage?: string;
  secondImage?: string;
};

const COMPARISON_FIELDS: {
  key: keyof DesignPayload;
  label: string;
}[] = [
  { key: "garment", label: "Garment" },
  { key: "color", label: "Color" },
  { key: "fabric", label: "Fabric" },
  { key: "pattern", label: "Pattern" },
  { key: "size", label: "Size" },
  { key: "sleeve_length", label: "Sleeves" },
  { key: "fit", label: "Fit" },
  { key: "description", label: "Description" },
];

function hexToRGB(
  color: string
): [number, number, number] {
  const hex = color.replace("#", "");

  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    return [200, 200, 200];
  }

  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
}

export function exportComparisonPDF(
  firstVersion: DesignVersion,
  secondVersion: DesignVersion,
  images: ComparisonImages = {}
): void {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth =
    pdf.internal.pageSize.getWidth();

  const pageHeight =
    pdf.internal.pageSize.getHeight();

  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  const changedFields = COMPARISON_FIELDS.filter(
    (field) =>
      firstVersion[field.key] !==
      secondVersion[field.key]
  );

  const unchangedCount =
    COMPARISON_FIELDS.length -
    changedFields.length;

  // ==========================================
  // HEADER
  // ==========================================

  function drawHeader(continued = false) {
    pdf.setFillColor(165, 61, 120);
    pdf.rect(0, 0, pageWidth, 36, "F");

    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(23);

    pdf.text("StyleVerse AI", margin, 17);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);

    pdf.text(
      continued
        ? "Design Version Comparison - Continued"
        : "Design Version Comparison Report",
      margin,
      27
    );

    pdf.setTextColor(45, 35, 45);
  }

  drawHeader();

  // ==========================================
  // REPORT TITLE
  // ==========================================

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);

  pdf.text(
    `Design #${firstVersion.design_id}`,
    margin,
    48
  );

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);

  pdf.text(
    `Version ${firstVersion.version_number} vs Version ${secondVersion.version_number}`,
    margin,
    56
  );

  pdf.setFontSize(9);
  pdf.setTextColor(110, 100, 110);

  pdf.text(
    `Generated: ${new Date().toLocaleString()}`,
    margin,
    63
  );

  // ==========================================
  // VERSION PREVIEW CARDS
  // ==========================================

  const cardGap = 8;

  const cardWidth =
    (contentWidth - cardGap) / 2;

  const cardHeight = 100;
  const cardY = 70;

  function drawVersionCard(
    version: DesignVersion,
    x: number,
    image?: string
  ) {
    pdf.setFillColor(252, 248, 251);
    pdf.setDrawColor(225, 205, 220);

    pdf.roundedRect(
      x,
      cardY,
      cardWidth,
      cardHeight,
      3,
      3,
      "FD"
    );

    pdf.setTextColor(45, 35, 45);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(13);

    pdf.text(
      `Version ${version.version_number}`,
      x + cardWidth / 2,
      cardY + 9,
      { align: "center" }
    );

    const previewX = x + 5;
    const previewY = cardY + 14;
    const previewWidth = cardWidth - 10;
    const previewHeight = 55;

    let imageAdded = false;

    // Add captured 3D preview if available.

    if (image) {
      try {
        const properties =
          pdf.getImageProperties(image);

        const scale = Math.min(
          previewWidth / properties.width,
          previewHeight / properties.height
        );

        const imageWidth =
          properties.width * scale;

        const imageHeight =
          properties.height * scale;

        pdf.addImage(
          image,
          "PNG",
          previewX +
            (previewWidth - imageWidth) / 2,
          previewY +
            (previewHeight - imageHeight) / 2,
          imageWidth,
          imageHeight
        );

        imageAdded = true;
      } catch {
        imageAdded = false;
      }
    }

    // Fall back to a color preview.

    if (!imageAdded) {
      const [red, green, blue] =
        hexToRGB(version.color);

      pdf.setFillColor(red, green, blue);

      pdf.roundedRect(
        previewX,
        previewY,
        previewWidth,
        previewHeight,
        3,
        3,
        "F"
      );
    }

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(110, 100, 110);

    pdf.text(
      imageAdded
        ? "3D Garment Preview"
        : "Color Preview",
      x + cardWidth / 2,
      cardY + 74,
      { align: "center" }
    );

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.setTextColor(45, 35, 45);

    pdf.text(
      `${version.garment} - ${version.fabric}`,
      x + cardWidth / 2,
      cardY + 81,
      { align: "center" }
    );

    pdf.setFontSize(9);
    pdf.setFont("helvetica", "normal");

    pdf.text(
      version.color.toUpperCase(),
      x + cardWidth / 2,
      cardY + 87,
      { align: "center" }
    );

    pdf.setFontSize(8);

    const dateLines = pdf.splitTextToSize(
      `Saved: ${version.created_at}`,
      cardWidth - 10
    ) as string[];

    pdf.text(
      dateLines,
      x + cardWidth / 2,
      cardY + 93,
      { align: "center" }
    );
  }

  drawVersionCard(
    firstVersion,
    margin,
    images.firstImage
  );

  drawVersionCard(
    secondVersion,
    margin + cardWidth + cardGap,
    images.secondImage
  );

  // ==========================================
  // COMPARISON SUMMARY
  // ==========================================

  const summaryY = cardY + cardHeight + 8;

  pdf.setFillColor(248, 235, 245);

  pdf.roundedRect(
    margin,
    summaryY,
    contentWidth,
    19,
    3,
    3,
    "F"
  );

  pdf.setTextColor(165, 61, 120);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12);

  pdf.text(
    `${changedFields.length} of ${COMPARISON_FIELDS.length} properties changed`,
    margin + 5,
    summaryY + 7
  );

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);

  pdf.text(
    `${unchangedCount} unchanged properties`,
    margin + 5,
    summaryY + 14
  );

  // ==========================================
  // COMPARISON TABLE
  // ==========================================

  const propertyWidth = 35;

  const valueWidth =
    (contentWidth - propertyWidth) / 2;

  const firstX = margin + propertyWidth;
  const secondX = firstX + valueWidth;

  const bottomLimit = pageHeight - 24;

  let currentY = summaryY + 30;

  function drawTableHeader() {
    pdf.setFillColor(165, 61, 120);

    pdf.rect(
      margin,
      currentY,
      contentWidth,
      10,
      "F"
    );

    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);

    pdf.text(
      "Property",
      margin + 3,
      currentY + 6
    );

    pdf.text(
      `Version ${firstVersion.version_number}`,
      firstX + 3,
      currentY + 6
    );

    pdf.text(
      `Version ${secondVersion.version_number}`,
      secondX + 3,
      currentY + 6
    );

    currentY += 10;
  }

  function startTablePage() {
    pdf.addPage();
    drawHeader(true);

    currentY = 47;
    drawTableHeader();
  }

  pdf.setTextColor(45, 35, 45);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);

  pdf.text(
    "Design Property Comparison",
    margin,
    currentY - 4
  );

  drawTableHeader();

  COMPARISON_FIELDS.forEach((field) => {
    const firstValue = String(
      firstVersion[field.key] ?? "-"
    );

    const secondValue = String(
      secondVersion[field.key] ?? "-"
    );

    const changed =
      firstVersion[field.key] !==
      secondVersion[field.key];

    pdf.setFontSize(10);
    pdf.setFont("helvetica", "normal");

    const firstLines = pdf.splitTextToSize(
      firstValue,
      valueWidth - 6
    ) as string[];

    const secondLines = pdf.splitTextToSize(
      secondValue,
      valueWidth - 6
    ) as string[];

    const totalLines = Math.max(
      firstLines.length,
      secondLines.length,
      1
    );

    let lineOffset = 0;

    // Split long descriptions across pages.

    while (lineOffset < totalLines) {
      const minimumHeight = changed ? 15 : 11;

      if (
        currentY + minimumHeight >
        bottomLimit
      ) {
        startTablePage();
      }

      const availableHeight =
        bottomLimit - currentY;

      const maxLines = Math.max(
        1,
        Math.floor((availableHeight - 6) / 5)
      );

      const linesToDraw = Math.min(
        maxLines,
        totalLines - lineOffset
      );

      const rowHeight = Math.max(
        minimumHeight,
        linesToDraw * 5 + 6
      );

      if (
        currentY + rowHeight > bottomLimit
      ) {
        startTablePage();
        continue;
      }

      if (changed) {
        pdf.setFillColor(250, 232, 244);
      } else {
        pdf.setFillColor(255, 255, 255);
      }

      pdf.rect(
        margin,
        currentY,
        contentWidth,
        rowHeight,
        "F"
      );

      pdf.setDrawColor(225, 215, 225);

      pdf.rect(
        margin,
        currentY,
        contentWidth,
        rowHeight
      );

      pdf.line(
        firstX,
        currentY,
        firstX,
        currentY + rowHeight
      );

      pdf.line(
        secondX,
        currentY,
        secondX,
        currentY + rowHeight
      );

      // Property label

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      pdf.setTextColor(45, 35, 45);

      pdf.text(
        field.label,
        margin + 3,
        currentY + 5
      );

      if (changed) {
        pdf.setFontSize(8);
        pdf.setTextColor(165, 61, 120);

        pdf.text(
          "Changed",
          margin + 3,
          currentY + 10
        );
      }

      // First and second version values

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(45, 35, 45);

      const firstChunk = firstLines.slice(
        lineOffset,
        lineOffset + linesToDraw
      );

      const secondChunk = secondLines.slice(
        lineOffset,
        lineOffset + linesToDraw
      );

      firstChunk.forEach((line, index) => {
        pdf.text(
          line,
          firstX + 3,
          currentY + 5 + index * 5
        );
      });

      secondChunk.forEach((line, index) => {
        pdf.text(
          line,
          secondX + 3,
          currentY + 5 + index * 5
        );
      });

      currentY += rowHeight;
      lineOffset += linesToDraw;
    }
  });

  // ==========================================
  // REPORT NOTES
  // ==========================================

  if (currentY + 20 > bottomLimit) {
    pdf.addPage();
    drawHeader(true);
    currentY = 47;
  }

  currentY += 9;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(110, 100, 110);

  const note =
    changedFields.length === 0
      ? "Both versions contain identical design properties."
      : "Highlighted rows indicate differences between the selected versions.";

  const noteLines = pdf.splitTextToSize(
    note,
    contentWidth
  ) as string[];

  pdf.text(
    noteLines,
    margin,
    currentY
  );

  // ==========================================
  // FOOTER ON EVERY PAGE
  // ==========================================

  const totalPages = pdf.getNumberOfPages();

  for (
    let page = 1;
    page <= totalPages;
    page++
  ) {
    pdf.setPage(page);

    pdf.setDrawColor(230, 220, 225);

    pdf.line(
      margin,
      pageHeight - 18,
      pageWidth - margin,
      pageHeight - 18
    );

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(120, 120, 120);

    pdf.text(
      "Created with StyleVerse AI",
      margin,
      pageHeight - 11
    );

    pdf.text(
      `Page ${page} of ${totalPages}`,
      pageWidth - margin,
      pageHeight - 11,
      { align: "right" }
    );
  }

  // ==========================================
  // DOWNLOAD PDF
  // ==========================================

  pdf.save(
    `styleverse-design-${firstVersion.design_id}-v${firstVersion.version_number}-vs-v${secondVersion.version_number}.pdf`
  );
}
