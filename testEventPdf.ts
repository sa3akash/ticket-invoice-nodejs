import { createEventTicket } from "./src/services/eventTicket.ts";
import fs from "node:fs";

async function main() {
  const categories = ["party", "music", "conference", "sports", "theater", "general"] as const;

  for (const category of categories) {
    console.log(`Generating ticket for category: ${category}...`);
    const doc = await createEventTicket({
      category,
      eventName: `${category.toUpperCase()} Event 2026`,
      eventSubtitle: `The Ultimate ${category} Experience`,
      passengerName: "Shakil Ahmed",
      venueName: "Grand Convention Center",
      venueAddress: "Plot 12, Gulshan Avenue, Dhaka",
      ticketType: "VIP Platinum",
      seat: ["Row A, Seat 1", "Row A, Seat 2"], // Multi-page support
      price: 2500,
      bookingId: `EVT-${category.toUpperCase()}-7730`,
      status: category === "general" ? "cancelled" : "confirmed", // Test watermark void stamps
    });

    const writeStream = fs.createWriteStream(`./event_${category}.pdf`);
    doc.pipe(writeStream);
    
    // Wait for the stream to write completely
    await new Promise<void>((resolve, reject) => {
      writeStream.on("finish", () => resolve());
      writeStream.on("error", (err) => reject(err));
    });
    console.log(`Saved event_${category}.pdf`);
  }

  console.log("All test PDFs successfully written to disk!");
}

main().catch(console.error);
