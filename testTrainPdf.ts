import { createTrainTicket } from "./src/services/trainTicket.ts";
import fs from "node:fs";

async function main() {
  console.log("Generating confirmed multi-page ticket...");
  const docConfirmed = await createTrainTicket({
    status: "confirmed",
    passengerName: "Shakil Ahmed",
    departureStation: "Dhaka",
    arrivalStation: "Sylhet",
    trainName: "Parabat Express",
    trainNumber: "709",
    seat: ["KA-10", "KA-11"],
    price: 650,
  });
  const writeStreamConfirmed = fs.createWriteStream("./train_ticket_confirmed.pdf");
  docConfirmed.pipe(writeStreamConfirmed);

  console.log("Generating cancelled single-page ticket...");
  const docCancelled = await createTrainTicket({
    status: "cancelled",
    passengerName: "Shakil Ahmed",
    departureStation: "Dhaka",
    arrivalStation: "Sylhet",
    trainName: "Parabat Express",
    trainNumber: "709",
    seat: ["KA-12"],
    price: 650,
  });
  const writeStreamCancelled = fs.createWriteStream("./train_ticket_cancelled.pdf");
  docCancelled.pipe(writeStreamCancelled);

  console.log("Done! Files written to train_ticket_confirmed.pdf and train_ticket_cancelled.pdf");
}

main().catch(console.error);
