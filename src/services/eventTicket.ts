import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

export interface StatusConfig {
  borderColor: string;
  glowColor: string;
  textColor: string;
  labelText: string;
  reportingTimeColor: string;
  reportingTimeText: string;
  watermarkText?: string;
  watermarkColor?: string;
}

export interface ThemeConfig {
  bgGradient: [string, string, string];
  accentColors: [string, string, string];
  stubBg: string;
  seatBadgeBg: string;
  seatBadgeText: string;
  textColorAccent: string;
}

export interface LayoutConfig {
  docWidth: number;
  docHeight: number;
  stubX: number;
  footerY: number;
  
  // Details positioning
  detailsX: number;
  organizerY: number;
  titleY: number;
  subtitleY: number;
  dateY: number;
  venueY: number;
  dividerY: number;
  
  // Pill Badge positioning
  pillX: number;
  pillY: number;
  pillW: number;
  pillH: number;
  
  // Grid Columns
  gridY: number;
  col1X: number;
  col2X: number;
  col3X: number;
  gridRowGap: number;
  
  // Detachable Stub positioning
  stubHeaderY: number;
  stubSubHeaderY: number;
  qrSize: number;
  qrY: number;
  stubBadgeY: number;
  stubBadgeW: number;
  stubBadgeH: number;
  stubTitleY: number;
  stubTimeY: number;
  stubSeatY: number;
  stubFooterY: number;
}

export const TICKET_CONFIG = {
  demoData: {
    eventName: "Neon Horizon Beats",
    eventSubtitle: "Live DJ Set & Laser Show",
    category: "theater", // party, music, conference, sports, theater, general
    date: "2026-06-15",
    time: "08:00 PM",
    venueName: "Thunderdome Arena",
    venueAddress: "Sector 4, Uttara, Dhaka",
    passengerName: "John Doe", // Attendee name
    ticketType: "VIP Access",
    seatNumber: "Row A, Seat 14",
    gate: "Gate 2",
    price: 1500,
    currency: "BDT",
    bookingId: "EVT8830129",
    status: "cancelled", // confirmed, pending, cancelled, refunded, expired
    paymentMethod: "bKash",
    transactionId: "TXN77391038",
    organizer: "Antigravity Events Ltd.",
    seat: [] as string[],
    imageUrl: "https://static.vecteezy.com/system/resources/previews/069/352/623/large_2x/crowd-enjoying-music-event-in-vibrant-lighting-free-photo.jpg",
  },
  statuses: {
    confirmed: {
      borderColor: "#10b981", // Emerald Green
      glowColor: "#064e3b",
      textColor: "#34d399",
      labelText: "CONFIRMED",
      reportingTimeColor: "#34d399",
      reportingTimeText: "GATES OPEN NOW",
    },
    cancelled: {
      borderColor: "#ef4444", // Red
      glowColor: "#7f1d1d",
      textColor: "#f87171",
      labelText: "CANCELLED",
      reportingTimeColor: "#f87171",
      reportingTimeText: "VOID / NO ENTRY",
      watermarkText: "CANCELLED",
      watermarkColor: "#ef4444",
    },
    pending: {
      borderColor: "#f59e0b", // Amber Orange
      glowColor: "#78350f",
      textColor: "#fbbf24",
      labelText: "PENDING",
      reportingTimeColor: "#fbbf24",
      reportingTimeText: "AWAITING PAYMENT",
    },
    refunded: {
      borderColor: "#8b5cf6", // Purple
      glowColor: "#4c1d95",
      textColor: "#a78bfa",
      labelText: "REFUNDED",
      reportingTimeColor: "#a78bfa",
      reportingTimeText: "VOID / REFUNDED",
      watermarkText: "REFUNDED",
      watermarkColor: "#8b5cf6",
    },
    expired: {
      borderColor: "#6b7280", // Gray
      glowColor: "#374151",
      textColor: "#9ca3af",
      labelText: "EXPIRED",
      reportingTimeColor: "#9ca3af",
      reportingTimeText: "EVENT ENDED",
      watermarkText: "EXPIRED",
      watermarkColor: "#6b7280",
    },
  } as Record<string, StatusConfig>,
  themes: {
    party: {
      bgGradient: ["#0b0813", "#08060f", "#040307"],
      accentColors: ["#ff007f", "#a855f7", "#3b82f6"],
      stubBg: "#06040a",
      seatBadgeBg: "#ff007f",
      seatBadgeText: "#ffffff",
      textColorAccent: "#ff73b9",
    },
    music: {
      bgGradient: ["#0a0b1c", "#070714", "#030309"],
      accentColors: ["#6366f1", "#fbbf24", "#ec4899"],
      stubBg: "#05050f",
      seatBadgeBg: "#fbbf24",
      seatBadgeText: "#000000",
      textColorAccent: "#fcd34d",
    },
    conference: {
      bgGradient: ["#0b1329", "#080e1e", "#03060c"],
      accentColors: ["#0ea5e9", "#0d9488", "#10b981"],
      stubBg: "#050914",
      seatBadgeBg: "#0d9488",
      seatBadgeText: "#ffffff",
      textColorAccent: "#38bdf8",
    },
    sports: {
      bgGradient: ["#141416", "#0e0e10", "#08080a"],
      accentColors: ["#e11d48", "#f97316", "#fbbf24"],
      stubBg: "#0a0a0c",
      seatBadgeBg: "#e11d48",
      seatBadgeText: "#ffffff",
      textColorAccent: "#fda4af",
    },
    theater: {
      bgGradient: ["#15060b", "#0d0407", "#050103"],
      accentColors: ["#d97706", "#9d174d", "#f59e0b"],
      stubBg: "#080204",
      seatBadgeBg: "#d97706",
      seatBadgeText: "#000000",
      textColorAccent: "#fcd34d",
    },
    general: {
      bgGradient: ["#0a0f1d", "#060a14", "#020307"],
      accentColors: ["#3b82f6", "#6366f1", "#38bdf8"],
      stubBg: "#03050c",
      seatBadgeBg: "#38bdf8",
      seatBadgeText: "#000000",
      textColorAccent: "#93c5fd",
    },
  } as Record<string, ThemeConfig>,
  layouts: {
    party: {
      docWidth: 600,
      docHeight: 240,
      stubX: 440,
      footerY: 210,
      detailsX: 25,
      organizerY: 18,
      titleY: 38,
      subtitleY: 56,
      dateY: 72,
      venueY: 85,
      dividerY: 110,
      pillX: 350,
      pillY: 14,
      pillW: 75,
      pillH: 15,
      gridY: 122,
      col1X: 25,
      col2X: 160,
      col3X: 295,
      gridRowGap: 28,
      stubHeaderY: 15,
      stubSubHeaderY: 25,
      qrSize: 75,
      qrY: 54,
      stubBadgeY: 144,
      stubBadgeW: 120,
      stubBadgeH: 18,
      stubTitleY: 172,
      stubTimeY: 182,
      stubSeatY: 192,
      stubFooterY: 221,
    },
    music: {
      docWidth: 640,
      docHeight: 250,
      stubX: 470,
      footerY: 220,
      detailsX: 30,
      organizerY: 20,
      titleY: 42,
      subtitleY: 62,
      dateY: 80,
      venueY: 95,
      dividerY: 118,
      pillX: 375,
      pillY: 16,
      pillW: 80,
      pillH: 16,
      gridY: 130,
      col1X: 30,
      col2X: 175,
      col3X: 320,
      gridRowGap: 30,
      stubHeaderY: 18,
      stubSubHeaderY: 28,
      qrSize: 80,
      qrY: 56,
      stubBadgeY: 150,
      stubBadgeW: 130,
      stubBadgeH: 20,
      stubTitleY: 180,
      stubTimeY: 192,
      stubSeatY: 202,
      stubFooterY: 231,
    },
    conference: {
      docWidth: 580,
      docHeight: 230,
      stubX: 420,
      footerY: 200,
      detailsX: 20,
      organizerY: 15,
      titleY: 34,
      subtitleY: 50,
      dateY: 66,
      venueY: 78,
      dividerY: 104,
      pillX: 330,
      pillY: 12,
      pillW: 70,
      pillH: 14,
      gridY: 116,
      col1X: 20,
      col2X: 150,
      col3X: 275,
      gridRowGap: 26,
      stubHeaderY: 14,
      stubSubHeaderY: 22,
      qrSize: 70,
      qrY: 50,
      stubBadgeY: 136,
      stubBadgeW: 110,
      stubBadgeH: 16,
      stubTitleY: 162,
      stubTimeY: 172,
      stubSeatY: 182,
      stubFooterY: 211,
    },
    sports: {
      docWidth: 620,
      docHeight: 260,
      stubX: 450,
      footerY: 230,
      detailsX: 25,
      organizerY: 22,
      titleY: 44,
      subtitleY: 64,
      dateY: 82,
      venueY: 96,
      dividerY: 122,
      pillX: 355,
      pillY: 18,
      pillW: 80,
      pillH: 16,
      gridY: 134,
      col1X: 25,
      col2X: 165,
      col3X: 305,
      gridRowGap: 32,
      stubHeaderY: 20,
      stubSubHeaderY: 30,
      qrSize: 80,
      qrY: 60,
      stubBadgeY: 154,
      stubBadgeW: 130,
      stubBadgeH: 20,
      stubTitleY: 186,
      stubTimeY: 198,
      stubSeatY: 208,
      stubFooterY: 241,
    },
    theater: {
      docWidth: 610,
      docHeight: 240,
      stubX: 450,
      footerY: 210,
      detailsX: 35,
      organizerY: 18,
      titleY: 38,
      subtitleY: 56,
      dateY: 72,
      venueY: 85,
      dividerY: 110,
      pillX: 360,
      pillY: 14,
      pillW: 75,
      pillH: 15,
      gridY: 122,
      col1X: 35,
      col2X: 170,
      col3X: 305,
      gridRowGap: 28,
      stubHeaderY: 15,
      stubSubHeaderY: 25,
      qrSize: 75,
      qrY: 54,
      stubBadgeY: 144,
      stubBadgeW: 120,
      stubBadgeH: 18,
      stubTitleY: 172,
      stubTimeY: 182,
      stubSeatY: 192,
      stubFooterY: 221,
    },
    general: {
      docWidth: 600,
      docHeight: 240,
      stubX: 440,
      footerY: 210,
      detailsX: 25,
      organizerY: 18,
      titleY: 38,
      subtitleY: 56,
      dateY: 72,
      venueY: 85,
      dividerY: 110,
      pillX: 350,
      pillY: 14,
      pillW: 75,
      pillH: 15,
      gridY: 122,
      col1X: 25,
      col2X: 160,
      col3X: 295,
      gridRowGap: 28,
      stubHeaderY: 15,
      stubSubHeaderY: 25,
      qrSize: 75,
      qrY: 54,
      stubBadgeY: 144,
      stubBadgeW: 120,
      stubBadgeH: 18,
      stubTitleY: 172,
      stubTimeY: 182,
      stubSeatY: 192,
      stubFooterY: 221,
    },
  } as Record<string, LayoutConfig>,
};

/**
 * Helper function to retrieve an image buffer from a URL or local file path.
 */
export async function getImageBuffer(imageSource: string): Promise<Buffer | null> {
  if (!imageSource) return null;

  if (imageSource.startsWith("http://") || imageSource.startsWith("https://")) {
    try {
      const response = await fetch(imageSource);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (error) {
      console.error(`Failed to fetch image from URL: ${imageSource}`, error);
      return null;
    }
  }

  try {
    if (fs.existsSync(imageSource)) {
      return await fs.promises.readFile(imageSource);
    }
  } catch (error) {
    console.error(`Failed to read local image file: ${imageSource}`, error);
  }
  return null;
}

/**
 * Helper function to format price amounts with currency symbols.
 */
export const formatPrice = (amount: number, currencyCode: string = "BDT") => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch (e) {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
};

/**
 * Draws the background gradient for the ticket.
 */
export function drawTicketBackground(
  doc: PDFKit.PDFDocument,
  width: number,
  height: number,
  bgGradient: [string, string, string],
) {
  const [color1 = "#000000", color2 = "#000000", color3 = "#000000"] = bgGradient;
  const bgGrad = doc.linearGradient(0, 0, width, height);
  bgGrad.stop(0, color1);
  bgGrad.stop(0.5, color2);
  bgGrad.stop(1, color3);
  doc.rect(0, 0, width, height).fill(bgGrad);
}

/**
 * Draws the poster image with cover fitting and gradient fade overlay.
 */
export function drawPosterImage(
  doc: PDFKit.PDFDocument,
  imageBuffer: Buffer,
  width: number,
  height: number,
  bgGradient: [string, string, string],
) {
  try {
    doc.save();
    // Draw background image using the cover option so it scales and fits perfectly
    doc.image(imageBuffer, 0, 0, {
      cover: [width, height],
      align: "center",
      valign: "center",
    });

    const [color1 = "#000000", color2 = "#000000", color3 = "#000000"] = bgGradient;
    // Dark linear gradient overlay on top of the image to blend smoothly and keep text legible
    const imageFadeGrad = doc.linearGradient(0, 0, width, height);
    imageFadeGrad.stop(0, color1, 0.5);    // 50% opacity on the far left
    imageFadeGrad.stop(0.65, color2, 0.85);  // 85% opacity in the middle
    imageFadeGrad.stop(1, color3, 0.98);     // Almost solid boundary
    doc.rect(0, 0, width, height).fill(imageFadeGrad);
    doc.restore();
  } catch (error) {
    console.error("Error drawing poster image:", error);
  }
}

/**
 * Draws the main content details on the left side of the ticket.
 */
export function drawTicketDetails(
  doc: PDFKit.PDFDocument,
  data: {
    organizer?: string;
    eventName: string;
    eventSubtitle?: string;
    date: string;
    time: string;
    venueName: string;
    venueAddress: string;
    passengerName?: string;
    ticketType?: string;
    currentSeat: string;
    bookingId: string;
    priceText: string;
    gate?: string;
  },
  theme: ThemeConfig,
  config: StatusConfig,
  layout: LayoutConfig,
) {
  // Organizer / Host
  doc.fillColor("#64748b")
    .font("Helvetica-Bold")
    .fontSize(6.5)
    .text((data.organizer || "OFFICIAL ENTRY PASS").toUpperCase(), layout.detailsX, layout.organizerY, { characterSpacing: 0.5 });

  // Status Pill Badge
  const { pillX, pillY, pillW, pillH } = layout;

  doc.save();
  doc.roundedRect(pillX, pillY, pillW, pillH, 3).fill(config.glowColor);
  doc.roundedRect(pillX, pillY, pillW, pillH, 3).lineWidth(0.8).strokeColor(config.borderColor).stroke();
  doc.fillColor(config.textColor)
    .font("Helvetica-Bold")
    .fontSize(6.5)
    .text(config.labelText, pillX, pillY + 4.5, {
      width: pillW,
      align: "center",
    });
  doc.restore();

  // Event Title
  doc.fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(15)
    .text(data.eventName.toUpperCase(), layout.detailsX, layout.titleY, { width: 310, ellipsis: true });

  // Event Subtitle
  doc.fillColor(theme.textColorAccent)
    .font("Helvetica-Bold")
    .fontSize(8)
    .text((data.eventSubtitle || "").toUpperCase(), layout.detailsX, layout.subtitleY, { width: 310, ellipsis: true });

  // Date & Time block
  const formattedDate = new Date(data.date).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  doc.fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .text(`${formattedDate}  |  ${data.time}`, layout.detailsX, layout.dateY);

  // Venue Address
  doc.fillColor("#94a3b8")
    .font("Helvetica")
    .fontSize(7.5)
    .text(`${data.venueName} \u2022 ${data.venueAddress}`, layout.detailsX, layout.venueY, { width: 390, height: 20, ellipsis: true });

  // Thin Horizontal Divider
  doc.save();
  doc.moveTo(layout.detailsX, layout.dividerY)
    .lineTo(layout.stubX - 15, layout.dividerY)
    .lineWidth(0.5)
    .strokeColor("#1e293b")
    .stroke();
  doc.restore();

  // Grid Section
  const { gridY, col1X, col2X, col3X, gridRowGap } = layout;

  const drawGridItem = (label: string, value: string, x: number, y: number) => {
    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text(label.toUpperCase(), x, y);

    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(value, x, y + 8, {
        width: 120,
        height: 12,
        ellipsis: true,
      });
  };

  // Row 1
  drawGridItem("Attendee Name", data.passengerName || "Guest Attendee", col1X, gridY);

  // Seat Badge
  doc.fillColor("#64748b")
    .font("Helvetica-Bold")
    .fontSize(5.5)
    .text("SEAT ASSIGNED", col2X, gridY);
  doc.save();
  doc.roundedRect(col2X, gridY + 7, 60, 13, 3).fill(theme.seatBadgeBg);
  doc.fillColor(theme.seatBadgeText)
    .font("Helvetica-Bold")
    .fontSize(8)
    .text(data.currentSeat, col2X, gridY + 9.5, { width: 60, align: "center" });
  doc.restore();

  drawGridItem("Booking Reference", data.bookingId, col3X, gridY);

  // Row 2
  doc.fillColor("#64748b")
    .font("Helvetica-Bold")
    .fontSize(5.5)
    .text("TICKET CLASS", col1X, gridY + gridRowGap);

  doc.fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(8.5)
    .text(data.ticketType || "General Admission", col1X, gridY + gridRowGap + 8, { width: 110, ellipsis: true });

  // Draw gold star badge for premium tiers
  const isVip = (data.ticketType || "").toUpperCase().includes("VIP") ||
                (data.ticketType || "").toUpperCase().includes("PREMIUM") ||
                (data.ticketType || "").toUpperCase().includes("PLATINUM");
  if (isVip) {
    doc.save();
    doc.fillColor("#fbbf24");
    const starX = col1X + Math.min(doc.widthOfString(data.ticketType || "General Admission"), 100) + 6;
    const starY = gridY + gridRowGap + 8;
    if (starX < col2X - 8) {
      doc.moveTo(starX, starY)
        .lineTo(starX + 2, starY + 3)
        .lineTo(starX + 5, starY + 3)
        .lineTo(starX + 2.5, starY + 5.5)
        .lineTo(starX + 4.5, starY + 9)
        .lineTo(starX, starY + 7.5)
        .lineTo(starX - 4.5, starY + 9)
        .lineTo(starX - 2.5, starY + 5.5)
        .lineTo(starX - 5, starY + 3)
        .lineTo(starX - 2, starY + 3)
        .closePath()
        .fill();
    }
    doc.restore();
  }

  drawGridItem("Gate / Entrance", data.gate || "Main Entry Gate", col2X, gridY + gridRowGap);

  doc.fillColor("#64748b")
    .font("Helvetica-Bold")
    .fontSize(5.5)
    .text("TOTAL PAID", col3X, gridY + gridRowGap);
  doc.fillColor(theme.textColorAccent)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text(data.priceText, col3X, gridY + gridRowGap + 8);

  // Watermark/Stamp overlay for voided/inactive tickets
  if (config.watermarkText && config.watermarkColor) {
    doc.save();
    doc.translate(layout.stubX / 2 + layout.detailsX, layout.docHeight / 2 - 10);
    doc.rotate(-10);

    const stampW = 200;
    const stampH = 30;
    const stampX = -stampW / 2;
    const stampY = -stampH / 2;

    doc.strokeColor(config.watermarkColor)
      .lineWidth(1.2)
      .strokeOpacity(0.25)
      .roundedRect(stampX, stampY, stampW, stampH, 3)
      .stroke();

    doc.strokeColor(config.watermarkColor)
      .lineWidth(0.5)
      .strokeOpacity(0.25)
      .roundedRect(stampX + 1.5, stampY + 1.5, stampW - 3, stampH - 3)
      .stroke();

    doc.fillColor(config.watermarkColor)
      .fillOpacity(0.25)
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(config.watermarkText, stampX, stampY + 9, {
        width: stampW,
        align: "center",
        characterSpacing: 1.5,
      });

    doc.restore();
  }
}

/**
 * Draws the detachable stub on the right side.
 */
export function drawDetachableStub(
  doc: PDFKit.PDFDocument,
  data: {
    eventName: string;
    date: string;
    time: string;
    currentSeat: string;
    bookingId: string;
    ticketType?: string;
  },
  theme: ThemeConfig,
  qrCodeBuffer: Buffer,
  layout: LayoutConfig,
) {
  const { stubX, docWidth: width, docHeight: height, footerY } = layout;
  const { stubHeaderY, stubSubHeaderY, qrSize, qrY, stubBadgeY, stubBadgeW, stubBadgeH, stubTitleY, stubTimeY, stubSeatY, stubFooterY } = layout;

  doc.save();
  doc.rect(stubX, 0, width - stubX, height).fill(theme.stubBg);
  doc.rect(stubX, 0, width - stubX, height).lineWidth(0.5).strokeColor("#111827").stroke();
  doc.restore();

  // Stub Header Text
  doc.fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(8)
    .text("DETACHABLE STUB", stubX, stubHeaderY, {
      width: width - stubX,
      align: "center",
    });

  doc.fillColor("#475569")
    .font("Helvetica")
    .fontSize(5)
    .text("PASSENGER COPY", stubX, stubSubHeaderY, {
      width: width - stubX,
      align: "center",
      characterSpacing: 0.5,
    });

  // QR Code Box (white background container for scanning contrast)
  const qrX = stubX + (width - stubX - qrSize) / 2;

  doc.save();
  doc.roundedRect(qrX - 3, qrY - 3, qrSize + 6, qrSize + 6, 3)
    .fillColor("#ffffff")
    .strokeColor("#1e293b")
    .lineWidth(0.5)
    .fillAndStroke();

  doc.image(qrCodeBuffer, qrX, qrY, { width: qrSize, height: qrSize });
  doc.restore();

  // Ticket Type Badge below QR code
  const typeBadgeX = stubX + (width - stubX - stubBadgeW) / 2;

  doc.save();
  doc.roundedRect(typeBadgeX, stubBadgeY, stubBadgeW, stubBadgeH, 3).fill(theme.seatBadgeBg);
  doc.fillColor(theme.seatBadgeText)
    .font("Helvetica-Bold")
    .fontSize(8.5)
    .text((data.ticketType || "General Admission").toUpperCase(), typeBadgeX, stubBadgeY + 5, {
      width: stubBadgeW,
      align: "center",
    });
  doc.restore();

  // Event title on stub
  doc.fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(8)
    .text(data.eventName.length > 20 ? data.eventName.substring(0, 20) + "..." : data.eventName, stubX, stubTitleY, {
      width: width - stubX,
      align: "center",
    });

  // Time on stub
  const formattedDate = new Date(data.date).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  doc.fillColor("#64748b")
    .font("Helvetica")
    .fontSize(6.5)
    .text(`${formattedDate} | ${data.time}`, stubX, stubTimeY, {
      width: width - stubX,
      align: "center",
    });

  // Seat and Booking Reference on stub
  doc.fillColor("#475569")
    .font("Helvetica")
    .fontSize(6)
    .text(`SEAT: ${data.currentSeat} | ${data.bookingId}`, stubX, stubSeatY, {
      width: width - stubX,
      align: "center",
    });

  // Terms inside footer
  doc.fillColor("#475569")
    .font("Helvetica")
    .fontSize(5)
    .text("TERMS: Present ticket at gate for entry. Carry valid photo ID. Non-transferable & non-refundable. Host is not responsible for personal belongings or injury.", 25, footerY + 8, {
      width: stubX - 50,
      lineGap: 1,
    });

  // Stub footer text
  doc.fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(7)
    .text("ADMIT ONE", stubX, stubFooterY, {
      width: width - stubX,
      align: "center",
    });
}

/**
 * Draws perforation dotted lines and circular punch holes.
 */
export function drawPerforationAndPunchHoles(
  doc: PDFKit.PDFDocument,
  stubX: number,
  height: number,
) {
  doc.save();
  doc.moveTo(stubX, 0)
    .lineTo(stubX, height)
    .dash(3, { space: 4 })
    .lineWidth(1.2)
    .strokeColor("#1e293b")
    .stroke()
    .undash();

  // Circular punch holes cutouts (filled with white to simulate notch cuts)
  doc.circle(stubX, 0, 6).fill("#ffffff");
  doc.circle(stubX, height, 6).fill("#ffffff");
  doc.restore();
}

/**
 * Generates an event ticket PDF document.
 */
export async function createEventTicket(
  ticketData: Partial<typeof TICKET_CONFIG.demoData> = {},
) {
  const data = { ...TICKET_CONFIG.demoData, ...ticketData };
  const {
    eventName,
    eventSubtitle,
    category,
    date,
    time,
    venueName,
    venueAddress,
    passengerName,
    ticketType,
    seatNumber,
    gate,
    price,
    currency,
    bookingId,
    status,
    organizer,
    seat,
  } = data;

  const normalizedCategory = (category || "").trim().toLowerCase();
  const theme = (TICKET_CONFIG.themes[normalizedCategory] || TICKET_CONFIG.themes.general) as ThemeConfig;
  const layout = (TICKET_CONFIG.layouts[normalizedCategory] || TICKET_CONFIG.layouts.general) as LayoutConfig;

  const seatList = Array.isArray(seat) && seat.length > 0 ? seat : [seatNumber || "GEN"];

  const doc = new PDFDocument({
    size: [layout.docWidth, layout.docHeight],
    margin: 0,
  });

  const normalizedStatus = (status || "").trim().toLowerCase();
  const config = (TICKET_CONFIG.statuses[normalizedStatus] || TICKET_CONFIG.statuses.confirmed) as StatusConfig;
  const priceText = formatPrice(price, currency);

  // --- PRE-LOAD IMAGE BUFFER (Optimized: Load once, reuse for multiple pages) ---
  let imageBuffer: Buffer | null = null;
  if (data.imageUrl) {
    imageBuffer = await getImageBuffer(data.imageUrl);
  }

  for (let i = 0; i < seatList.length; i++) {
    const currentSeat = seatList[i] ?? "GEN";

    if (i > 0) {
      doc.addPage({
        size: [layout.docWidth, layout.docHeight],
        margin: 0,
      });
    }

    // Generate QR code for this specific seat
    const qrCodeBuffer = await QRCode.toBuffer(
      `TICKET:EVENT|BOOKING:${bookingId}|EVENT:${eventName}|TICKETTYPE:${ticketType}|SEAT:${currentSeat}|PASSENGER:${passengerName}`,
      { margin: 1 },
    );

    // 1. Draw base card background
    drawTicketBackground(doc, layout.docWidth, layout.docHeight, theme.bgGradient);

    // 2. Draw poster image (filling main details area) if buffer exists
    if (imageBuffer) {
      drawPosterImage(doc, imageBuffer, layout.stubX, layout.docHeight, theme.bgGradient);
    }

    // 3. Draw main ticket details, badges and watermark
    drawTicketDetails(
      doc,
      {
        organizer,
        eventName,
        eventSubtitle,
        date,
        time,
        venueName,
        venueAddress,
        passengerName,
        ticketType,
        currentSeat,
        bookingId,
        priceText,
        gate,
      },
      theme,
      config,
      layout,
    );

    // 4. Draw Detachable Stub
    drawDetachableStub(
      doc,
      {
        eventName,
        date,
        time,
        currentSeat,
        bookingId,
        ticketType,
      },
      theme,
      qrCodeBuffer,
      layout,
    );

    // 5. Draw Perforation line & Ticket Punch holes
    drawPerforationAndPunchHoles(doc, layout.stubX, layout.docHeight);
  }

  doc.end();
  return doc;
}
