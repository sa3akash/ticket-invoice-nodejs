import { Buffer } from "node:buffer";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

const demoBusTripData = {
  operatorName: "Dhaka Metro",
  tripId: "882026054265",
  bookingId: "DMB882026054265",
  passengerName: "John Doe",
  date: "2026-06-15",
  time: "09:30 AM",
  seat: ["A1", "A2", "A3"],
  boardingPoint: "Dhaka",
  droppingPoint: "Chittagong",
  customerName: "John Doe",
  bookingDate: "2026-06-01",
  transactionId: "TXN992026102",
  totalPrice: 45,
  offer: 5,
  finalPrice: 40,
  paymentMethod: "SSLCommerz",
  status: "Confirmed",
  qrCode: "https://example.com/qr-code",
  currency: "BDT",
};

const formatPrice = (amount: number, currencyCode: string = "USD") => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode,
    }).format(amount);
  } catch (e) {
    return `${currencyCode}${amount.toFixed(2)}`;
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
    reportingTimeText: "15 MINS PRIOR",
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

export async function generateBusTicketPDF(ticketData: Partial<typeof demoBusTripData> = {}) {
  const data = { ...demoBusTripData, ...ticketData };
  const {
    boardingPoint,
    droppingPoint,
    passengerName,
    date,
    time,
    seat,
    bookingId,
    operatorName,
    totalPrice,
    finalPrice,
    offer,
    status,
    paymentMethod,
    transactionId,
    tripId,
    currency,
  } = data;

  const seatList = Array.isArray(seat) ? seat : [seat];
  const docWidth = 600;
  const docHeight = 240;

  const doc = new PDFDocument({
    size: [docWidth, docHeight],
    margin: 0,
  });

  const STUB_X = 440;

  const normalizedStatus = (status || "").trim().toLowerCase();
  const config = statusConfigs[normalizedStatus] || {
    pillColor: "#059669",
    textColor: "#ffffff",
    labelText: (status || "CONFIRMED").toUpperCase(),
    reportingTimeColor: "#059669",
    reportingTimeText: "15 MINS PRIOR",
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
      `BOOKING:${bookingId}|TRIP:${tripId}|SEAT:${currentSeat}|PASSENGER:${passengerName}`,
      { margin: 1 }
    );

    // --- CARD BACKGROUND ---
    doc.rect(0, 0, docWidth, docHeight).fill("#ffffff");

    // --- HEADER BANNERS ---
    const headerHeight = 45;
    // Main ticket header banner
    doc.rect(0, 0, STUB_X, headerHeight).fill("#1e1b4b");
    // Stub header banner (slate accent color)
    doc.rect(STUB_X, 0, docWidth - STUB_X, headerHeight).fill("#1e293b");

    // Bus Logo Mark (Modern speed lines icon in sky blue)
    doc.save();
    doc.fillColor("#38bdf8");
    doc.rect(20, 16, 3, 10).fill();
    doc.rect(25, 14, 3, 14).fill();
    doc.rect(30, 18, 3, 6).fill();
    doc.restore();

    // Operator/Company Name
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(11)
      .text(operatorName.toUpperCase(), 38, 15);

    // Subtitle in Header
    doc.fillColor("#94a3b8")
      .font("Helvetica")
      .fontSize(5.5)
      .text("EXPRESS INTERCITY TRANSIT", 38, 26, { characterSpacing: 0.5 });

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
      .text(boardingPoint.substring(0, 3).toUpperCase(), 32, cardY + 10);
    // Boarding Station Label
    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(7.5)
      .text(boardingPoint, 32, cardY + 28);

    // Timeline Connection Line
    doc.save();
    doc.moveTo(80, cardY + 18)
      .lineTo(170, cardY + 18)
      .lineWidth(1)
      .strokeColor("#cbd5e1")
      .stroke();

    // Nodes on timeline
    doc.circle(80, cardY + 18, 2.5)
      .fillColor("#ffffff")
      .strokeColor("#2563eb")
      .lineWidth(1)
      .fillAndStroke();

    doc.circle(170, cardY + 18, 2.5)
      .fillColor("#2563eb")
      .fill();

    doc.fillColor("#94a3b8")
      .font("Helvetica-Bold")
      .fontSize(5)
      .text("AC BUS", 80, cardY + 8, { width: 90, align: "center" });
    doc.restore();

    // Dropping Code
    doc.fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(15)
      .text(droppingPoint.substring(0, 3).toUpperCase(), 180, cardY + 10);
    // Dropping Station Label
    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(7.5)
      .text(droppingPoint, 180, cardY + 28);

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
      .text("DEPARTURE DATE & TIME", 270, cardY + 10);

    doc.fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(`${new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}  |  ${time}`, 270, cardY + 19);

    doc.fillColor("#475569")
      .font("Helvetica")
      .fontSize(7)
      .text("Service Type: AC Business Class", 270, cardY + 31);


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
    drawGridItem("Passenger Name", passengerName, 20, gridY);
    drawGridItem("Boarding Point", `${boardingPoint} Arambagh Counter`, 20, gridY + 26);
    
    doc.fillColor("#94a3b8")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("REPORTING TIME", 20, gridY + 52);
    
    // Dynamic reporting time color and text based on status
    const cleanTime = time.replace(/AM|PM/gi, "").trim();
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
    doc.roundedRect(160, gridY + 6, 50, 14, 3).fill("#e0e7ff");
    doc.fillColor("#4338ca")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(currentSeat, 160, gridY + 9, { width: 50, align: "center" });
    doc.restore();

    drawGridItem("Dropping Point", `${droppingPoint} Dampara Counter`, 160, gridY + 26);
    drawGridItem("Carrier", "Dhaka Metro Express", 160, gridY + 52);

    // Column 3 (x = 300)
    drawGridItem("Booking Reference", bookingId, 300, gridY);
    
    // Dashed border card enclosing Total Paid only
    // doc.save();
    // doc.strokeColor("#cbd5e1")
    //   .lineWidth(0.8)
    //   .dash(2, { space: 2 })
    //   .roundedRect(292, gridY + 47, 132, 26, 4)
    //   .stroke();
    // doc.restore();
    
    doc.fillColor("#94a3b8")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("FARE SUMMARY", 300, gridY + 26);
    doc.fillColor("#475569")
      .font("Helvetica")
      .fontSize(6.5)
      .text(`Fare: ${formatPrice(totalPrice, currency)} | Discount: -${formatPrice(offer, currency)}`, 300, gridY + 34);

    doc.fillColor("#94a3b8")
      .font("Helvetica-Bold")
      .fontSize(5.5)
      .text("TOTAL PAID", 300, gridY + 52);
    
    doc.fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(9.5);
    
    const priceText = formatPrice(finalPrice, currency);
    const priceWidth = doc.widthOfString(priceText);
    doc.text(priceText, 300, gridY + 60);
    
    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(6.5)
      .text(`via ${paymentMethod}`, 300 + priceWidth + 5, gridY + 62.5);

    // Watermark/Stamp overlay for voided/inactive tickets
    if (config.watermarkText && config.watermarkColor) {
      doc.save();
      // Draw watermark stamp on the main ticket centered on the grid
      doc.translate(210, 155);
      doc.rotate(-12);
      
      const stampW = 140;
      const stampH = 34;
      const stampX = -stampW / 2;
      const stampY = -stampH / 2;
      
      // Outer border
      doc.strokeColor(config.watermarkColor)
        .lineWidth(1.5)
        .strokeOpacity(0.18)
        .roundedRect(stampX, stampY, stampW, stampH, 4)
        .stroke();
      
      // Inner border
      doc.strokeColor(config.watermarkColor)
        .lineWidth(0.6)
        .strokeOpacity(0.18)
        .roundedRect(stampX + 2, stampY + 2, stampW - 4, stampH - 4)
        .stroke();
        
      // Stamp text
      doc.fillColor(config.watermarkColor)
        .fillOpacity(0.18)
        .font("Helvetica-Bold")
        .fontSize(13)
        .text(config.watermarkText, stampX, stampY + 11, {
          width: stampW,
          align: "center",
          characterSpacing: 1.5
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
    doc.roundedRect(seatBadgeX, seatBadgeY, seatBadgeW, seatBadgeH, 3).fill("#1e1b4b");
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
      .text(`${boardingPoint.substring(0, 3).toUpperCase()} \u2192 ${droppingPoint.substring(0, 3).toUpperCase()}`, STUB_X, 175, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Departure time on stub
    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(6.5)
      .text(`${time}`, STUB_X, 185, {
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

    // Main section footer banner (Indigo)
    doc.rect(0, footerY, STUB_X, footerHeight).fill("#1e1b4b");
    // Stub section footer banner (Slate/Charcoal)
    doc.rect(STUB_X, footerY, docWidth - STUB_X, footerHeight).fill("#1e293b");

    // Terms inside footer
    doc.fillColor("#cbd5e1")
      .font("Helvetica")
      .fontSize(5)
      .text("TERMS: Present this digital copy at counter to claim physical boarding pass. Carry valid photo ID during travel. Non-refundable and non-transferable.", 20, footerY + 7, {
        width: 400,
        lineGap: 1.5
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
    doc.fillColor("#2563eb")
      .fillOpacity(0.02)
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(operatorName.toUpperCase(), 0, 0, { characterSpacing: 1.5 });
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

