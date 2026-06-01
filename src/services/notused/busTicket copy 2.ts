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
};


export async function generateBusTicketPDF() {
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
  } = demoBusTripData;

  const seatList = Array.isArray(seat) ? seat : [seat];
  const docWidth = 600;
  const docHeight = 240;

  const doc = new PDFDocument({
    size: [docWidth, docHeight],
    margin: 0,
  });

  const STUB_X = 440;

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
    // Stub header banner (slightly different accent color)
    doc.rect(STUB_X, 0, docWidth - STUB_X, headerHeight).fill("#1e293b");

    // Bus Logo Mark (Vector drawing)
    doc.save();
    doc.fillColor("#38bdf8"); // Sky blue logo accent
    doc.roundedRect(20, 16, 16, 12, 2.5).fill();
    // Wheels
    doc.fillColor("#0f172a");
    doc.circle(24, 28, 2).fill();
    doc.circle(32, 28, 2).fill();
    // Windows
    doc.fillColor("#ffffff");
    doc.rect(22, 19, 3, 3).fill();
    doc.rect(26, 19, 3, 3).fill();
    doc.rect(30, 19, 2, 3).fill(); // side mirror / front window
    doc.restore();

    // Operator/Company Name
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(11)
      .text(operatorName.toUpperCase(), 42, 15);

    // Subtitle in Header
    doc.fillColor("#94a3b8")
      .font("Helvetica")
      .fontSize(6)
      .text("PREMIUM INTERCITY SERVICE", 42, 26, { characterSpacing: 0.5 });

    // Status Pill Badge (Right-aligned in header, left of perforation)
    const pillX = 340;
    const pillY = 14;
    const pillW = 80;
    const pillH = 16;

    doc.save();
    doc.roundedRect(pillX, pillY, pillW, pillH, 8).fill("#059669"); // Green badge
    doc.fillColor("#ffffff")
      .font("Helvetica-Bold")
      .fontSize(7)
      .text(status.toUpperCase(), pillX, pillY + 4.5, {
        width: pillW,
        align: "center",
      });
    doc.restore();

    // --- SUB-HEADER / ROUTE SECTION ---
    const routeY = 62;
    doc.fillColor("#1e1b4b")
      .font("Helvetica-Bold")
      .fontSize(15)
      .text(boardingPoint.toUpperCase(), 20, routeY, { width: 110, height: 18, ellipsis: true });

    // Arrow symbol in route
    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(12)
      .text("\u2192", 135, routeY - 1); // Unicode right arrow

    doc.fillColor("#1e1b4b")
      .font("Helvetica-Bold")
      .fontSize(15)
      .text(droppingPoint.toUpperCase(), 160, routeY, { width: 220, height: 18, ellipsis: true });

    // Trip ID
    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(7)
      .text(`TRIP ID: ${tripId}`, 20, routeY + 18);

    // --- GRID DETAILS SECTION ---
    const gridY = 100;
    const colWidth = 135;

    const drawGridItem = (label: string, value: string, x: number, y: number, isAccent = false) => {
      doc.fillColor("#94a3b8")
        .font("Helvetica-Bold")
        .fontSize(5.5)
        .text(label.toUpperCase(), x, y);

      doc.fillColor(isAccent ? "#059669" : "#0f172a")
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(value, x, y + 8, {
          width: colWidth - 10,
          height: 12,
          ellipsis: true,
        });
    };

    // Row 1
    drawGridItem("Passenger Name", passengerName, 20, gridY);
    drawGridItem(
      "Departure Date & Time",
      `${new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}  |  ${time}`,
      155,
      gridY
    );
    drawGridItem("Seat Number", currentSeat, 295, gridY, true);

    // Row 2
    drawGridItem("Boarding Point", `${boardingPoint} Counter`, 20, gridY + 28);
    drawGridItem("Dropping Point", `${droppingPoint} Terminal`, 155, gridY + 28);
    drawGridItem("Class / Type", "AC Business", 295, gridY + 28);

    // --- SEPARATOR LINE ---
    doc.moveTo(20, 166)
      .lineTo(420, 166)
      .lineWidth(0.5)
      .stroke("#e2e8f0");

    // --- FOOTER SECTION ---
    const footerY = 176;

    // Terms micro-text
    doc.fillColor("#94a3b8")
      .font("Helvetica")
      .fontSize(5)
      .text("• Please arrive 15 minutes before departure.", 20, footerY);
    doc.text("• This ticket is non-refundable and non-transferable.", 20, footerY + 6);
    doc.text("• Show this digital copy or printed PDF at the counter for boarding.", 20, footerY + 12);

    // Fare breakdown
    const priceLabelX = 265;
    doc.fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(6)
      .text("FARE BREAKDOWN", priceLabelX, footerY - 5);

    const priceText = `Fare: $${totalPrice}   Discount: -$${offer}   Total: $${finalPrice}`;
    doc.fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(7.5)
      .text(priceText, priceLabelX, footerY + 3);

    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(6)
      .text(`Paid via ${paymentMethod} (TXN: ${transactionId})`, priceLabelX, footerY + 11);

    // --- STUB / BOARDING PASS BACKGROUND ---
    // Soft grey background for the stub section to separate it visually
    doc.save();
    doc.rect(STUB_X, headerHeight, docWidth - STUB_X, docHeight - headerHeight).fill("#f8fafc");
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
      .fontSize(5.5)
      .text("PASSENGER COPY", STUB_X, 24, {
        width: docWidth - STUB_X,
        align: "center",
        characterSpacing: 0.5,
      });

    // QR Code Container Card
    const qrSize = 65;
    const qrX = STUB_X + (docWidth - STUB_X - qrSize) / 2; // center qr in stub
    const qrY = 60;

    doc.save();
    doc.roundedRect(qrX - 3, qrY - 3, qrSize + 6, qrSize + 6, 3)
      .fillColor("#ffffff")
      .strokeColor("#e2e8f0")
      .lineWidth(0.5)
      .fillAndStroke();

    doc.image(qrCodeBuffer, qrX, qrY, { width: qrSize, height: qrSize });
    doc.restore();

    // Seat Number below QR code
    doc.fillColor("#1e1b4b")
      .font("Helvetica-Bold")
      .fontSize(12)
      .text(`SEAT ${currentSeat}`, STUB_X, 142, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Booking ID on stub
    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(7)
      .text(bookingId, STUB_X, 157, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Route on stub
    doc.fillColor("#475569")
      .font("Helvetica-Bold")
      .fontSize(7)
      .text(`${boardingPoint.substring(0, 3).toUpperCase()} \u2192 ${droppingPoint.substring(0, 3).toUpperCase()}`, STUB_X, 171, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Departure time on stub
    doc.fillColor("#64748b")
      .font("Helvetica")
      .fontSize(6.5)
      .text(`${time}`, STUB_X, 181, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Bottom Scan text
    doc.fillColor("#94a3b8")
      .font("Helvetica")
      .fontSize(5)
      .text("SCAN AT BOARDING", STUB_X, 204, {
        width: docWidth - STUB_X,
        align: "center",
      });

    // Vertical Watermark on the edge of the stub
    doc.save();
    doc.translate(588, 135);
    doc.rotate(-90);
    doc.fillColor("#1e1b4b")
      .fillOpacity(0.03)
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(operatorName.toUpperCase(), 0, 0, { characterSpacing: 1.5 });
    doc.restore();

    // --- TICKET CARD BORDER & PUNCH HOLES ---
    // Outer border of the entire ticket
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

    // Circular punch holes cutouts (filled with white to simulate clipping at page margins)
    doc.circle(STUB_X, 0, 6).fill("#ffffff");
    doc.circle(STUB_X, docHeight, 6).fill("#ffffff");
    doc.restore();
  }

  doc.end();
  return doc;
}



