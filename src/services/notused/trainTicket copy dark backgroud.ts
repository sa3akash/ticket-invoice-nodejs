import { Buffer } from "node:buffer";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

const demoTrainTicketData = {
  departureStation: "Dhaka",
  arrivalStation: "Chittagong",
  trainName: "Suborno Express",
  trainNumber: "701",
  seatNumber: "KA-12",
  seatType: "AC CHAIR",
  price: 780,
  bookingId: "TRN8830129",
  departureDateTime: "2026-06-15T07:00:00",
  arrivalDateTime: "2026-06-15T12:30:00",
  journeyDate: "2026-06-15",
  journeyTime: "07:00 AM",
  seat: ["KA-12", "KA-13", "KA-14"],
  status: "confirmed",
  passengerName: "John Doe",
  paymentMethod: "bKash",
  transactionId: "TXN77391038",
  currency: "BDT",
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
    reportingTimeText: "30 MINS PRIOR",
  },
  cancelled: {
    borderColor: "#ef4444", // Red
    glowColor: "#7f1d1d",
    textColor: "#f87171",
    labelText: "CANCELLED",
    reportingTimeColor: "#f87171",
    reportingTimeText: "TICKET VOID",
    watermarkText: "VOID / CANCELLED",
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
    reportingTimeText: "TICKET VOID",
    watermarkText: "REFUNDED",
    watermarkColor: "#8b5cf6",
  },
  expired: {
    borderColor: "#6b7280", // Gray
    glowColor: "#374151",
    textColor: "#9ca3af",
    labelText: "EXPIRED",
    reportingTimeColor: "#9ca3af",
    reportingTimeText: "GATE CLOSED",
    watermarkText: "EXPIRED",
    watermarkColor: "#6b7280",
  },
};

export async function createTrainTicket(ticketData: Partial<typeof demoTrainTicketData> = {}) {
  const data = { ...demoTrainTicketData, ...ticketData };
  const {
    departureStation,
    arrivalStation,
    trainName,
    trainNumber,
    seatNumber,
    seatType,
    price,
    bookingId,
    departureDateTime,
    arrivalDateTime,
    journeyDate,
    journeyTime,
    seat,
    status,
    passengerName,
    paymentMethod,
    currency,
  } = data;

  const seatList = Array.isArray(seat) && seat.length > 0 ? seat : [seatNumber || "GEN"];
  const docWidth = 600;
  const docHeight = 240;

  const doc = new PDFDocument({
    size: [docWidth, docHeight],
    margin: 0,
  });

  const STUB_X = 440;
  const headerHeight = 45;
  const footerY = 210;
  const footerHeight = 30;

  const normalizedStatus = (status || "").trim().toLowerCase();
  const config = statusConfigs[normalizedStatus] || {
    borderColor: "#10b981",
    glowColor: "#064e3b",
    textColor: "#34d399",
    labelText: (status || "CONFIRMED").toUpperCase(),
    reportingTimeColor: "#34d399",
    reportingTimeText: "30 MINS PRIOR",
  };

  const timeDisplay = journeyTime || (departureDateTime ? new Date(departureDateTime).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : "");
  const dateDisplay = journeyDate ? new Date(journeyDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : (departureDateTime ? new Date(departureDateTime).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");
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
      `TICKET:TRAIN|BOOKING:${bookingId}|TRAIN:${trainName}(${trainNumber})|SEAT:${currentSeat}|PASSENGER:${passengerName}`,
      { margin: 1 },
    );

    // --- CARD BACKGROUND (DARK MODE) ---
    doc.rect(0, 0, docWidth, docHeight).fill("#0b0f19");

    // --- LEFT STRIPE ACCENT (VIBRANT SUNSET GRADIENT) ---
    const stripeGrad = doc.linearGradient(0, 0, 0, docHeight);
    stripeGrad.stop(0, "#f43f5e"); // Rose
    stripeGrad.stop(0.5, "#a855f7"); // Purple
    stripeGrad.stop(1, "#3b82f6"); // Blue
    doc.rect(0, 0, 6, docHeight).fill(stripeGrad);

    // --- BACKGROUND VECTOR ART (TRAIN TRACK WAVES) ---
    doc.save();
    doc.lineWidth(0.8);
    doc.strokeColor("#1e293b").strokeOpacity(0.4);
    // Track line 1
    doc.moveTo(10, 120).bezierCurveTo(150, 40, 300, 200, STUB_X - 10, 120).stroke();
    // Track line 2
    doc.moveTo(10, 135).bezierCurveTo(150, 55, 300, 215, STUB_X - 10, 135).stroke();
    // Track line 3
    doc.moveTo(10, 150).bezierCurveTo(150, 70, 300, 230, STUB_X - 10, 150).stroke();

    // Parallel speed lines
    doc.strokeColor("#334155").strokeOpacity(0.12);
    doc.lineWidth(0.5);
    for (let x = 20; x < STUB_X; x += 15) {
      doc.moveTo(x, 0).lineTo(x + 20, 15).stroke();
    }
    doc.restore();

    // --- HEADER BANNERS (DARK TRANSLUCENT COVERS) ---
    doc.rect(6, 0, STUB_X - 6, headerHeight).fill("#0f172a");

    // Train Front Profile Logo (Head-on)
    doc.save();
    doc.translate(25, 10);
    // Tracks
    doc.fillColor("#475569").rect(0, 19, 20, 1.5).fill();
    doc.fillColor("#64748b").rect(3, 20.5, 2, 4).fill();
    doc.rect(15, 20.5, 2, 4).fill();
    // Train cabin body
    doc.fillColor("#0ea5e9").roundedRect(2, 2, 16, 15, 4).fill();
    // Train window
    doc.fillColor("#0f172a").roundedRect(4, 4, 12, 6, 1).fill();
    // Golden headlights
    doc.fillColor("#fbbf24").circle(6, 13, 1.3).fill();
    doc.circle(14, 13, 1.3).fill();
    doc.restore();

    // Railway/Company Name
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("METRO RAIL EXPRESS", 52, 14);

    // Subtitle in Header
    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("BANGLADESH RAILWAY NETWORK", 52, 26, { characterSpacing: 0.5 });

    // Status Pill Badge (Glowing neon style)
    const pillX = 345;
    const pillY = 14;
    const pillW = 75;
    const pillH = 16;

    doc.save();
    doc.roundedRect(pillX, pillY, pillW, pillH, 4).fill(config.glowColor);
    doc.roundedRect(pillX, pillY, pillW, pillH, 4).lineWidth(1).strokeColor(config.borderColor).stroke();
    doc.fillColor(config.textColor)
      .font("Helvetica-Bold")
      .fontSize(6.5)
      .text(config.labelText, pillX, pillY + 5, {
        width: pillW,
        align: "center",
      });
    doc.restore();

    // --- ROUTE & SCHEDULE PANEL (y = 50 to y = 106) ---
    const cardY = 50;
    const cardH = 56;
    const cardW = 400;

    // Draw dark glassmorphic card background
    doc.save();
    const panelGrad = doc.linearGradient(20, cardY, 420, cardY);
    panelGrad.stop(0, "#111827", 0.9); // Slate 900
    panelGrad.stop(1, "#030712", 0.9); // Slate 950
    doc.roundedRect(20, cardY, cardW, cardH, 5).fill(panelGrad);
    doc.roundedRect(20, cardY, cardW, cardH, 5)
      .lineWidth(0.5)
      .strokeColor("#1f2937")
      .stroke();
    doc.restore();

    // Boarding Code
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(departureStation.substring(0, 3).toUpperCase(), 35, cardY + 12);
    // Boarding Station Label
    doc.fillColor("#94a3b8")
      .font("Helvetica")
      .fontSize(7.5)
      .text(departureStation, 35, cardY + 34);

    // Timeline Connection Line
    doc.save();
    doc.moveTo(90, cardY + 22)
      .lineTo(180, cardY + 22)
      .lineWidth(1.2)
      .strokeColor("#38bdf8")
      .stroke();

    // Nodes
    doc.circle(90, cardY + 22, 2.5)
      .fillColor("#ffffff")
      .strokeColor("#0ea5e9")
      .lineWidth(1)
      .fillAndStroke();

    doc.circle(180, cardY + 22, 2.5)
      .fillColor("#0ea5e9")
      .fill();

    doc.fillColor("#0ea5e9")
      .font("Helvetica-Bold")
      .fontSize(5)
      .text("DIRECT ROUTE", 90, cardY + 12, { width: 90, align: "center" });
    doc.restore();

    // Dropping Code
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(arrivalStation.substring(0, 3).toUpperCase(), 195, cardY + 12);
    // Dropping Station Label
    doc.fillColor("#94a3b8")
      .font("Helvetica")
      .fontSize(7.5)
      .text(arrivalStation, 195, cardY + 34);

    // Partition Line
    doc.save();
    doc.moveTo(260, cardY + 8)
      .lineTo(260, cardY + 48)
      .lineWidth(0.5)
      .strokeColor("#374151")
      .stroke();
    doc.restore();

    // Date & Time block
    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("SCHEDULE & DEPARTURE", 275, cardY + 11);

    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(`${dateDisplay}  |  ${timeDisplay}`, 275, cardY + 21);

    doc.fillColor("#0ea5e9")
      .font("Helvetica")
      .fontSize(7)
      .text(`Train: ${trainName} (${trainNumber})`, 275, cardY + 34);

    // --- DETAILS SECTION GRID (y = 120 to y = 200) ---
    const gridY = 120;
    const colWidth = 135;

    const drawGridItem = (label: string, value: string, x: number, y: number) => {
      doc.fillColor("#64748b")
        .font("Helvetica-Bold")
        .fontSize(5.5)
        .text(label.toUpperCase(), x, y);

      doc.fillColor("#ffffff")
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text(value, x, y + 8, {
          width: colWidth - 10,
          height: 12,
          ellipsis: true,
        });
    };

    // Column 1 (x = 20)
    drawGridItem("Passenger Name", passengerName || "Guest Passenger", 20, gridY);
    drawGridItem("Departure Station", `${departureStation} Station`, 20, gridY + 26);

    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("BOARDING DEADLINE", 20, gridY + 52);

    const cleanTime = timeDisplay.replace(/AM|PM/gi, "").trim();
    doc.fillColor(config.reportingTimeColor)
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(`${cleanTime} - ${config.reportingTimeText}`, 20, gridY + 60);

    // Column 2 (x = 160)
    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("SEAT ASSIGNED", 160, gridY);
    // Neon Indigo Border/Fill for Seat
    doc.save();
    doc.roundedRect(160, gridY + 7, 60, 14, 3).fill("#1e1b4b");
    doc.roundedRect(160, gridY + 7, 60, 14, 3).lineWidth(0.5).strokeColor("#4338ca").stroke();
    doc.fillColor("#a5b4fc")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(currentSeat, 160, gridY + 10, { width: 60, align: "center" });
    doc.restore();

    drawGridItem("Arrival Station", `${arrivalStation} Station`, 160, gridY + 26);
    drawGridItem("Train Name / No.", `${trainName} (#${trainNumber})`, 160, gridY + 52);

    // Column 3 (x = 300)
    drawGridItem("Booking Reference", bookingId, 300, gridY);

    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("TICKET CLASS", 300, gridY + 26);
    doc.fillColor("#fbbf24")
      .font("Helvetica-Bold")
      .fontSize(8)
      .text(seatType || "AC CHAIR", 300, gridY + 34);

    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("TOTAL FARE", 300, gridY + 52);

    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(9.5);

    doc.text(priceText, 300, gridY + 60);

    if (paymentMethod) {
      const priceWidth = doc.widthOfString(priceText);
      doc.fillColor("#94a3b8")
        .font("Helvetica")
        .fontSize(6.5)
        .text(`via ${paymentMethod}`, 300 + priceWidth + 5, gridY + 62.5);
    }

    // Watermark/Stamp overlay for voided/inactive tickets
    if (config.watermarkText && config.watermarkColor) {
      doc.save();
      doc.translate(210, 155);
      doc.rotate(-12);

      const stampW = 140;
      const stampH = 34;
      const stampX = -stampW / 2;
      const stampY = -stampH / 2;

      doc.strokeColor(config.watermarkColor)
        .lineWidth(1.5)
        .strokeOpacity(0.25)
        .roundedRect(stampX, stampY, stampW, stampH, 4)
        .stroke();

      doc.strokeColor(config.watermarkColor)
        .lineWidth(0.6)
        .strokeOpacity(0.25)
        .roundedRect(stampX + 2, stampY + 2, stampW - 4, stampH - 4)
        .stroke();

      doc.fillColor(config.watermarkColor)
        .fillOpacity(0.25)
        .font("Helvetica-Bold")
        .fontSize(13)
        .text(config.watermarkText, stampX, stampY + 11, {
          width: stampW,
          align: "center",
          characterSpacing: 1.5,
        });

      doc.restore();
    }

    // --- STUB / BOARDING PASS BACKGROUND (x = 440 to x = 600) ---
    doc.save();
    doc.rect(STUB_X, 0, docWidth - STUB_X, docHeight).fill("#080c14");
    // Draw fine dividing border
    doc.rect(STUB_X, 0, docWidth - STUB_X, docHeight).lineWidth(0.5).strokeColor("#1e293b").stroke();
    doc.restore();

    // Stub Header Text
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(8)
      .text("BOARDING PASS", STUB_X, 14, {
        width: docWidth - STUB_X,
        align: "center",
      });

    doc.fillColor("#475569")
      .font("Helvetica")
      .fontSize(5)
      .text("PASSENGER COPY STUB", STUB_X, 24, {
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

    // Seat Identifier Badge below QR code (Vibrant Gold badge)
    const seatBadgeY = 144;
    const seatBadgeW = 120;
    const seatBadgeH = 20;
    const seatBadgeX = STUB_X + (docWidth - STUB_X - seatBadgeW) / 2;

    doc.save();
    doc.roundedRect(seatBadgeX, seatBadgeY, seatBadgeW, seatBadgeH, 3).fill("#fbbf24");
    doc.fillColor("#000000")
      .font("Helvetica-Bold")
      .fontSize(9)
      .text(`SEAT ${currentSeat}`, seatBadgeX, seatBadgeY + 6, {
        width: seatBadgeW,
        align: "center",
      });
    doc.restore();

    // Route on stub
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(8)
      .text(`${departureStation.substring(0, 3).toUpperCase()} \u2192 ${arrivalStation.substring(0, 3).toUpperCase()}`, STUB_X, 175, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Departure time on stub
    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(6.5)
      .text(`${timeDisplay}`, STUB_X, 185, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Booking Reference ID on stub
    doc.fillColor("#475569")
      .font("Helvetica")
      .fontSize(6)
      .text(bookingId, STUB_X, 195, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // --- FOOTER BANNERS (y = 210 to y = 240) ---
    // Main section footer banner (Ultra Dark slate)
    doc.rect(6, footerY, STUB_X - 6, footerHeight).fill("#030712");
    // Stub section footer banner (Black slate)
    doc.rect(STUB_X, footerY, docWidth - STUB_X, footerHeight).fill("#020617");

    // Terms inside footer
    doc.fillColor("#475569")
      .font("Helvetica")
      .fontSize(5)
      .text("TERMS: Present this digital copy at gate to claim entry/boarding. Carry valid photo ID card during travel. Tickets are non-transferable and non-refundable.", 20, footerY + 7, {
        width: 400,
        lineGap: 1.5,
      });

    // Stub footer text
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(7)
      .text("SCAN AT GATE", STUB_X, footerY + 11, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Vertical Watermark on the edge of the stub
    doc.save();
    doc.translate(588, 130);
    doc.rotate(-90);
    doc.fillColor("#38bdf8")
      .fillOpacity(0.015)
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(trainName.toUpperCase(), 0, 0, { characterSpacing: 1.5 });
    doc.restore();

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
