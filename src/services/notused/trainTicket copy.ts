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
  pillColor: string;
  textColor: string;
  labelText: string;
  reportingTimeColor: string;
  reportingTimeText: string;
  watermarkText?: string;
  watermarkColor?: string;
}

const statusConfigs: Record<string, StatusConfig> = {
  confirmed: {
    pillColor: "#059669", // Emerald Green
    textColor: "#ffffff",
    labelText: "CONFIRMED",
    reportingTimeColor: "#059669",
    reportingTimeText: "30 MINS PRIOR",
  },
  cancelled: {
    pillColor: "#dc2626", // Crimson Red
    textColor: "#ffffff",
    labelText: "CANCELLED",
    reportingTimeColor: "#dc2626",
    reportingTimeText: "TICKET VOID",
    watermarkText: "CANCELLED",
    watermarkColor: "#dc2626",
  },
  pending: {
    pillColor: "#d97706", // Amber Orange
    textColor: "#ffffff",
    labelText: "PENDING",
    reportingTimeColor: "#d97706",
    reportingTimeText: "AWAITING PAYMENT",
  },
  refunded: {
    pillColor: "#7c3aed", // Purple
    textColor: "#ffffff",
    labelText: "REFUNDED",
    reportingTimeColor: "#7c3aed",
    reportingTimeText: "TICKET VOID",
    watermarkText: "REFUNDED",
    watermarkColor: "#7c3aed",
  },
  expired: {
    pillColor: "#4b5563", // Gray/Slate
    textColor: "#ffffff",
    labelText: "EXPIRED",
    reportingTimeColor: "#4b5563",
    reportingTimeText: "GATE CLOSED",
    watermarkText: "EXPIRED",
    watermarkColor: "#4b5563",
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
    transactionId,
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

  const normalizedStatus = (status || "").trim().toLowerCase();
  const config = statusConfigs[normalizedStatus] || {
    pillColor: "#059669",
    textColor: "#ffffff",
    labelText: (status || "CONFIRMED").toUpperCase(),
    reportingTimeColor: "#059669",
    reportingTimeText: "30 MINS PRIOR",
  };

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

    // --- CARD BACKGROUND ---
    doc.rect(0, 0, docWidth, docHeight).fill("#ffffff");

    // --- HEADER BANNERS ---
    // Main ticket header banner: Elegant midnight blue/indigo
    doc.rect(0, 0, STUB_X, headerHeight).fill("#0f172a");
    // Stub header banner: Slate/Charcoal accent
    doc.rect(STUB_X, 0, docWidth - STUB_X, headerHeight).fill("#1e293b");

    // Train Logo Mark (High-speed bullet train profile)
    doc.save();
    // Background circle for icon
    doc.circle(30, 22, 13).fillColor("#1e293b").fill();
    // Train front shape
    doc.fillColor("#38bdf8");
    doc.moveTo(22, 27)
      .lineTo(31, 27)
      .quadraticCurveTo(36, 27, 37, 23)
      .lineTo(37, 18)
      .quadraticCurveTo(36, 15, 31, 15)
      .lineTo(22, 15)
      .closePath()
      .fill();
    // Train window
    doc.fillColor("#0f172a");
    doc.roundedRect(29, 17, 6, 4, 1).fill();
    // Tracks line
    doc.fillColor("#94a3b8");
    doc.rect(20, 29, 19, 1.5).fill();
    doc.restore();

    // Railway/Company Name
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("BANGLADESH RAILWAY", 50, 14);

    // Subtitle in Header
    doc.fillColor("#38bdf8")
      .font("Helvetica")
      .fontSize(5.5)
      .text("NATIONAL RAILWAY E-SERVICES", 50, 26, { characterSpacing: 0.5 });

    // Status Pill Badge (Dynamic color and text based on config)
    const pillX = 345;
    const pillY = 15;
    const pillW = 75;
    const pillH = 15;

    doc.save();
    doc.roundedRect(pillX, pillY, pillW, pillH, 4).fill(config.pillColor);
    doc.fillColor(config.textColor)
      .font("Helvetica-Bold")
      .fontSize(6.5)
      .text(config.labelText, pillX, pillY + 4.5, {
        width: pillW,
        align: "center",
      });
    doc.restore();

    // --- ROUTE & SCHEDULE CARD (y = 54 to y = 104) ---
    const cardY = 54;
    const cardH = 50;
    const cardW = 400;

    // Draw shaded card background
    doc.save();
    doc.roundedRect(20, cardY, cardW, cardH, 4).fill("#f8fafc");
    doc.roundedRect(20, cardY, cardW, cardH, 4)
      .lineWidth(0.5)
      .strokeColor("#e2e8f0")
      .stroke();
    doc.restore();

    // Boarding Code
    doc.fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(15)
      .text(departureStation.substring(0, 3).toUpperCase(), 32, cardY + 10);
    // Boarding Station Label
    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(7.5)
      .text(departureStation, 32, cardY + 28);

    // Timeline Connection Line
    doc.save();
    doc.moveTo(80, cardY + 18)
      .lineTo(170, cardY + 18)
      .lineWidth(1)
      .strokeColor("#cbd5e1")
      .stroke();

    // Train transit line visual
    doc.circle(80, cardY + 18, 2.5)
      .fillColor("#ffffff")
      .strokeColor("#0ea5e9")
      .lineWidth(1)
      .fillAndStroke();

    doc.circle(170, cardY + 18, 2.5)
      .fillColor("#0ea5e9")
      .fill();

    doc.fillColor("#0ea5e9")
      .font("Helvetica-Bold")
      .fontSize(5)
      .text("HIGH-SPEED", 80, cardY + 8, { width: 90, align: "center" });
    doc.restore();

    // Dropping Code
    doc.fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(15)
      .text(arrivalStation.substring(0, 3).toUpperCase(), 180, cardY + 10);
    // Dropping Station Label
    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(7.5)
      .text(arrivalStation, 180, cardY + 28);

    // Right Partition of Card (Date & Time)
    doc.save();
    doc.moveTo(255, cardY + 8)
      .lineTo(255, cardY + 42)
      .lineWidth(0.5)
      .strokeColor("#e2e8f0")
      .stroke();
    doc.restore();

    // Date & Time block
    doc.fillColor("#94a3b8")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("JOURNEY DATE & TIME", 270, cardY + 10);

    const timeDisplay = journeyTime || (departureDateTime ? new Date(departureDateTime).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : "");
    const dateDisplay = journeyDate ? new Date(journeyDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : (departureDateTime ? new Date(departureDateTime).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");

    doc.fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(`${dateDisplay}  |  ${timeDisplay}`, 270, cardY + 19);

    doc.fillColor("#475569")
      .font("Helvetica")
      .fontSize(7)
      .text(`Train: ${trainName} (${trainNumber})`, 270, cardY + 31);

    // --- DETAILS SECTION GRID (y = 114 to y = 200) ---
    const gridY = 114;
    const colWidth = 135;

    const drawGridItem = (label: string, value: string, x: number, y: number) => {
      doc.fillColor("#94a3b8")
        .font("Helvetica-Bold")
        .fontSize(5.5)
        .text(label.toUpperCase(), x, y);

      doc.fillColor("#0f172a")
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

    doc.fillColor("#94a3b8")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("BOARDING DEADLINE", 20, gridY + 52);

    // Dynamic reporting time color and text based on status
    const cleanTime = timeDisplay.replace(/AM|PM/gi, "").trim();
    doc.fillColor(config.reportingTimeColor)
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(`${cleanTime} - ${config.reportingTimeText}`, 20, gridY + 60);

    // Column 2 (x = 160)
    doc.fillColor("#94a3b8")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("SEAT ASSIGNED", 160, gridY);
    // Indigo pill for Seat
    doc.save();
    doc.roundedRect(160, gridY + 6, 60, 14, 3).fill("#e0e7ff");
    doc.fillColor("#4338ca")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(currentSeat, 160, gridY + 9, { width: 60, align: "center" });
    doc.restore();

    drawGridItem("Arrival Station", `${arrivalStation} Station`, 160, gridY + 26);
    drawGridItem("Train Name/No.", `${trainName} (${trainNumber})`, 160, gridY + 52);

    // Column 3 (x = 300)
    drawGridItem("Booking Reference", bookingId, 300, gridY);

    doc.fillColor("#94a3b8")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("TICKET CLASS", 300, gridY + 26);
    doc.fillColor("#475569")
      .font("Helvetica")
      .fontSize(7.5)
      .text(seatType || "AC CHAIR", 300, gridY + 34);

    doc.fillColor("#94a3b8")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("TOTAL FARE", 300, gridY + 52);

    doc.fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(9.5);

    const priceText = formatPrice(price, currency);
    const priceWidth = doc.widthOfString(priceText);
    doc.text(priceText, 300, gridY + 60);

    if (paymentMethod) {
      doc.fillColor("#64748b")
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
        .strokeOpacity(0.18)
        .roundedRect(stampX, stampY, stampW, stampH, 4)
        .stroke();

      doc.strokeColor(config.watermarkColor)
        .lineWidth(0.6)
        .strokeOpacity(0.18)
        .roundedRect(stampX + 2, stampY + 2, stampW - 4, stampH - 4)
        .stroke();

      doc.fillColor(config.watermarkColor)
        .fillOpacity(0.18)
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
    doc.rect(STUB_X, headerHeight, docWidth - STUB_X, docHeight - headerHeight - 30).fill("#f8fafc");
    doc.restore();

    // Stub Header Text
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(8)
      .text("BOARDING PASS", STUB_X, 14, {
        width: docWidth - STUB_X,
        align: "center",
      });

    doc.fillColor("#94a3b8")
      .font("Helvetica")
      .fontSize(5)
      .text("PASSENGER COPY STUB", STUB_X, 24, {
        width: docWidth - STUB_X,
        align: "center",
        characterSpacing: 0.5,
      });

    // QR Code Box
    const qrSize = 75;
    const qrX = STUB_X + (docWidth - STUB_X - qrSize) / 2; // center QR in stub
    const qrY = 56;

    doc.save();
    doc.roundedRect(qrX - 3, qrY - 3, qrSize + 6, qrSize + 6, 3)
      .fillColor("#ffffff")
      .strokeColor("#e2e8f0")
      .lineWidth(0.5)
      .fillAndStroke();

    doc.image(qrCodeBuffer, qrX, qrY, { width: qrSize, height: qrSize });
    doc.restore();

    // Seat Identifier Badge below QR code
    const seatBadgeY = 144;
    const seatBadgeW = 120;
    const seatBadgeH = 20;
    const seatBadgeX = STUB_X + (docWidth - STUB_X - seatBadgeW) / 2;

    doc.save();
    doc.roundedRect(seatBadgeX, seatBadgeY, seatBadgeW, seatBadgeH, 3).fill("#0f172a");
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(9)
      .text(`SEAT ${currentSeat}`, seatBadgeX, seatBadgeY + 6, {
        width: seatBadgeW,
        align: "center",
      });
    doc.restore();

    // Route on stub
    doc.fillColor("#0f172a")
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
    doc.fillColor("#94a3b8")
      .font("Helvetica")
      .fontSize(6)
      .text(bookingId, STUB_X, 195, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // --- FOOTER BANNERS (y = 210 to y = 240) ---
    const footerY = 210;
    const footerHeight = 30;

    // Main section footer banner (Midnight Indigo)
    doc.rect(0, footerY, STUB_X, footerHeight).fill("#0f172a");
    // Stub section footer banner (Slate/Charcoal)
    doc.rect(STUB_X, footerY, docWidth - STUB_X, footerHeight).fill("#1e293b");

    // Terms inside footer
    doc.fillColor("#cbd5e1")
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
      .fillOpacity(0.02)
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(trainName.toUpperCase(), 0, 0, { characterSpacing: 1.5 });
    doc.restore();

    // --- TICKET CARD BORDER & PUNCH HOLES ---
    doc.rect(0, 0, docWidth, docHeight)
      .lineWidth(1)
      .strokeColor("#e2e8f0")
      .stroke();

    // Perforation line
    doc.save();
    doc.moveTo(STUB_X, 0)
      .lineTo(STUB_X, docHeight)
      .dash(3, { space: 4 })
      .lineWidth(1.2)
      .strokeColor("#cbd5e1")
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
