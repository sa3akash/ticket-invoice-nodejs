import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

const demoEventTicketData = {
  eventName: "Neon Horizon Beats",
  eventSubtitle: "Live DJ Set & Laser Show",
  category: "party", // party, music, conference, sports, theater, general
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
  status: "confirmed", // confirmed, pending, cancelled, refunded, expired
  paymentMethod: "bKash",
  transactionId: "TXN77391038",
  organizer: "Antigravity Events Ltd.",
  seat: [] as string[],
};

const formatPrice = (amount: number, currencyCode: string = "BDT") => {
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

interface StatusConfig {
  borderColor: string;
  glowColor: string;
  textColor: string;
  labelText: string;
  reportingTimeColor: string;
  reportingTimeText: string;
  watermarkText?: string;
  watermarkColor?: string;
}

const statusConfigs: Record<string, StatusConfig> = {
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
};

interface ThemeConfig {
  bgGradient: [string, string, string];
  accentColors: [string, string, string];
  stubBg: string;
  seatBadgeBg: string;
  seatBadgeText: string;
  textColorAccent: string;
}

const themeConfigs: Record<string, ThemeConfig> = {
  party: {
    bgGradient: ["#0b0813", "#08060f", "#040307"],
    accentColors: ["#ff007f", "#a855f7", "#3b82f6"],
    stubBg: "#06040a",
    seatBadgeBg: "#ff007f",
    seatBadgeText: "#000000",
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
};

export async function createEventTicket(ticketData: Partial<typeof demoEventTicketData> = {}) {
  const data = { ...demoEventTicketData, ...ticketData };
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
    paymentMethod,
    organizer,
    seat,
  } = data;

  const imagePath = path.resolve(process.cwd(), "public/event.jpg");
  const hasImage = fs.existsSync(imagePath);

  const normalizedCategory = (category || "").trim().toLowerCase();
  const theme = (themeConfigs[normalizedCategory] || themeConfigs["general"]) as ThemeConfig;

  const seatList = Array.isArray(seat) && seat.length > 0 ? seat : [seatNumber || "GEN"];
  const docWidth = 600;
  const docHeight = 240;

  const doc = new PDFDocument({
    size: [docWidth, docHeight],
    margin: 0,
  });

  const STUB_X = 440;
  const footerY = 210;

  const normalizedStatus = (status || "").trim().toLowerCase();
  const config = (statusConfigs[normalizedStatus] || statusConfigs.confirmed) as StatusConfig;
  const priceText = formatPrice(price, currency);

  for (let i = 0; i < seatList.length; i++) {
    const currentSeat = seatList[i] as string;

    if (i > 0) {
      doc.addPage({
        size: [docWidth, docHeight],
        margin: 0,
      });
    }

    // Generate QR code for this specific seat
    const qrCodeBuffer = await QRCode.toBuffer(
      `TICKET:EVENT|BOOKING:${bookingId}|EVENT:${eventName}|TICKETTYPE:${ticketType}|SEAT:${currentSeat}|PASSENGER:${passengerName}`,
      { margin: 1 },
    );

    // --- CARD BACKGROUND (SOLID MINIMAL GRADIENT) ---
    const bgGrad = doc.linearGradient(0, 0, docWidth, docHeight);
    bgGrad.stop(0, theme.bgGradient[0]);
    bgGrad.stop(0.5, theme.bgGradient[1]);
    bgGrad.stop(1, theme.bgGradient[2]);
    doc.rect(0, 0, docWidth, docHeight).fill(bgGrad);

    // --- LEFT POSTER BACKGROUND IMAGE MASK SHAPE (SLANTED POLYGON) ---
    if (hasImage) {
      try {
        doc.save();
        // Mask within a slanted polygon covering the left side
        doc.moveTo(0, 0);
        doc.lineTo(310, 0);
        doc.lineTo(210, docHeight);
        doc.lineTo(0, docHeight);
        doc.closePath();
        doc.clip();

        // Draw background image
        doc.image(imagePath, 0, 0, { width: 330, height: docHeight });

        // Dark linear gradient overlay on top of the image to blend smoothly and keep text legible
        const imageFadeGrad = doc.linearGradient(0, 0, 310, docHeight);
        imageFadeGrad.stop(0, theme.bgGradient[0], 0.5);    // 50% opacity on the far left
        imageFadeGrad.stop(0.65, theme.bgGradient[1], 0.85);  // 85% opacity in the middle
        imageFadeGrad.stop(1, theme.bgGradient[2], 0.98);     // Almost solid at the slanted boundary
        doc.rect(0, 0, 310, docHeight).fill(imageFadeGrad);
        doc.restore();

        // Glowing diagonal accent border lines along the cut boundary
        doc.save();
        doc.lineWidth(1.5);
        doc.strokeColor(theme.accentColors[0]).strokeOpacity(0.7);
        doc.moveTo(310, 0).lineTo(210, docHeight).stroke();

        doc.lineWidth(0.6);
        doc.strokeColor(theme.accentColors[1] || theme.accentColors[0]).strokeOpacity(0.3);
        doc.moveTo(316, 0).lineTo(216, docHeight).stroke();
        doc.restore();
      } catch (e) {
        // Fallback: simple stripe divider if image fails to render
        doc.save();
        doc.lineWidth(1.5);
        doc.strokeColor(theme.accentColors[0]).strokeOpacity(0.7);
        doc.moveTo(280, 0).lineTo(200, docHeight).stroke();
        doc.restore();
      }
    } else {
      // If no image, draw a clean vertical stripe divider
      doc.save();
      doc.lineWidth(1.5);
      doc.strokeColor(theme.accentColors[0]).strokeOpacity(0.7);
      doc.moveTo(280, 0).lineTo(200, docHeight).stroke();
      doc.restore();
    }

    // --- LEFT THIN ACCENT BAND ON THE FAR EDGE ---
    const stripeGrad = doc.linearGradient(0, 0, 0, docHeight);
    stripeGrad.stop(0, theme.accentColors[0]);
    stripeGrad.stop(0.5, theme.accentColors[1] || theme.accentColors[0]);
    stripeGrad.stop(1, theme.accentColors[2] || theme.accentColors[0]);
    doc.rect(0, 0, 4, docHeight).fill(stripeGrad);

    // --- CONTENT DETAILS AREA (x = 25 to 425) ---

    // Organizer / Host
    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(6.5)
      .text((organizer || "OFFICIAL ENTRY PASS").toUpperCase(), 25, 18, { characterSpacing: 0.5 });

    // Status Pill Badge
    const pillX = 350;
    const pillY = 14;
    const pillW = 75;
    const pillH = 15;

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
      .text(eventName.toUpperCase(), 25, 38, { width: 310, ellipsis: true });

    // Event Subtitle
    doc.fillColor(theme.textColorAccent)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text((eventSubtitle || "").toUpperCase(), 25, 56, { width: 310, ellipsis: true });

    // Date & Time block
    const formattedDate = new Date(date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .text(`${formattedDate}  |  ${time}`, 25, 72);

    // Venue Address
    doc.fillColor("#94a3b8")
      .font("Helvetica")
      .fontSize(7.5)
      .text(`${venueName} \u2022 ${venueAddress}`, 25, 85, { width: 390, height: 20, ellipsis: true });

    // Thin Horizontal Divider
    doc.save();
    doc.moveTo(25, 110)
      .lineTo(425, 110)
      .lineWidth(0.5)
      .strokeColor("#1e293b")
      .stroke();
    doc.restore();

    // --- GRID SECTION ---
    const gridY = 122;
    const col1X = 25;
    const col2X = 160;
    const col3X = 295;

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
    drawGridItem("Attendee Name", passengerName || "Guest Attendee", col1X, gridY);

    // Seat Pill Badge
    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("SEAT ASSIGNED", col2X, gridY);
    doc.save();
    doc.roundedRect(col2X, gridY + 7, 60, 13, 3).fill(theme.seatBadgeBg);
    doc.fillColor(theme.seatBadgeText)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text(currentSeat, col2X, gridY + 9.5, { width: 60, align: "center" });
    doc.restore();

    drawGridItem("Booking Reference", bookingId, col3X, gridY);

    // Row 2
    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("TICKET CLASS", col1X, gridY + 28);
    
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(ticketType || "General Admission", col1X, gridY + 36, { width: 110, ellipsis: true });

    // Draw gold star badge for premium tiers
    const isVip = (ticketType || "").toUpperCase().includes("VIP") || 
                  (ticketType || "").toUpperCase().includes("PREMIUM") || 
                  (ticketType || "").toUpperCase().includes("PLATINUM");
    if (isVip) {
      doc.save();
      doc.fillColor("#fbbf24");
      const starX = col1X + Math.min(doc.widthOfString(ticketType || "General Admission"), 100) + 4;
      const starY = gridY + 36;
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

    drawGridItem("Gate / Entrance", gate || "Main Entry Gate", col2X, gridY + 28);

    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("TOTAL PAID", col3X, gridY + 28);
    doc.fillColor(theme.textColorAccent)
      .font("Helvetica-Bold")
      .fontSize(9)
      .text(priceText, col3X, gridY + 36);

    // Watermark/Stamp overlay for voided/inactive tickets
    if (config.watermarkText && config.watermarkColor) {
      doc.save();
      doc.translate(280, 160);
      doc.rotate(-10);

      const stampW = 120;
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
        .fontSize(11)
        .text(config.watermarkText, stampX, stampY + 9, {
          width: stampW,
          align: "center",
          characterSpacing: 1.5,
        });

      doc.restore();
    }

    // --- STUB / Detachable Part (x = 440 to 600) ---
    doc.save();
    doc.rect(STUB_X, 0, docWidth - STUB_X, docHeight).fill(theme.stubBg);
    doc.rect(STUB_X, 0, docWidth - STUB_X, docHeight).lineWidth(0.5).strokeColor("#111827").stroke();
    doc.restore();

    // Stub Header Text
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(8)
      .text("DETACHABLE STUB", STUB_X, 15, {
        width: docWidth - STUB_X,
        align: "center",
      });

    doc.fillColor("#475569")
      .font("Helvetica")
      .fontSize(5)
      .text("PASSENGER COPY", STUB_X, 25, {
        width: docWidth - STUB_X,
        align: "center",
        characterSpacing: 0.5,
      });

    // QR Code Box (white background container for scanning contrast)
    const qrSize = 75;
    const qrX = STUB_X + (docWidth - STUB_X - qrSize) / 2;
    const qrY = 54;

    doc.save();
    doc.roundedRect(qrX - 3, qrY - 3, qrSize + 6, qrSize + 6, 3)
      .fillColor("#ffffff")
      .strokeColor("#1e293b")
      .lineWidth(0.5)
      .fillAndStroke();

    doc.image(qrCodeBuffer, qrX, qrY, { width: qrSize, height: qrSize });
    doc.restore();

    // Ticket Type Badge below QR code
    const typeBadgeY = 144;
    const typeBadgeW = 120;
    const typeBadgeH = 18;
    const typeBadgeX = STUB_X + (docWidth - STUB_X - typeBadgeW) / 2;

    doc.save();
    doc.roundedRect(typeBadgeX, typeBadgeY, typeBadgeW, typeBadgeH, 3).fill(theme.seatBadgeBg);
    doc.fillColor(theme.seatBadgeText)
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(ticketType.toUpperCase(), typeBadgeX, typeBadgeY + 5, {
        width: typeBadgeW,
        align: "center",
      });
    doc.restore();

    // Event title on stub
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(8)
      .text(eventName.length > 20 ? eventName.substring(0, 20) + "..." : eventName, STUB_X, 172, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Time on stub
    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(6.5)
      .text(`${formattedDate} | ${time}`, STUB_X, 182, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Seat and Booking Reference on stub
    doc.fillColor("#475569")
      .font("Helvetica")
      .fontSize(6)
      .text(`SEAT: ${currentSeat} | ${bookingId}`, STUB_X, 192, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Terms inside footer
    doc.fillColor("#475569")
      .font("Helvetica")
      .fontSize(5)
      .text("TERMS: Present ticket at gate for entry. Carry valid photo ID. Non-transferable & non-refundable. Host is not responsible for personal belongings or injury.", 25, 218, {
        width: 390,
        lineGap: 1,
      });

    // Stub footer text
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(7)
      .text("ADMIT ONE", STUB_X, footerY + 11, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // --- TICKET CARD BORDER & PUNCH HOLES ---
    doc.rect(0, 0, docWidth, docHeight)
      .lineWidth(1)
      .strokeColor("#1e293b")
      .stroke();

    // Perforation line
    doc.save();
    doc.moveTo(STUB_X, 0)
      .lineTo(STUB_X, docHeight)
      .dash(3, { space: 4 })
      .lineWidth(1.2)
      .strokeColor("#1e293b")
      .stroke()
      .undash();

    // Circular punch holes cutouts (filled with white to simulate notch cuts)
    doc.circle(STUB_X, 0, 6).fill("#ffffff");
    doc.circle(STUB_X, docHeight, 6).fill("#ffffff");
    doc.restore();
  }

  doc.end();
  return doc;
}