"use server";

import { ShipmentStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { ActionState, errorState, successState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";
import {
  messageFromError,
  parseEnumValue,
  parseInteger,
  parseOptionalDate,
  requiredText,
  ValidationError,
} from "@/lib/validation";

const shipmentStatuses: ShipmentStatus[] = ["PLANNED", "LOADING", "IN_TRANSIT", "DELIVERED", "INSTALLED"];

function requiredDate(formData: FormData, key: string, label: string) {
  const value = parseOptionalDate(formData, key, label);

  if (!value) {
    throw new ValidationError(`${label} is required.`);
  }

  return value;
}

function shipmentInput(formData: FormData) {
  const projectId = requiredText(formData, "projectId", "Project");
  const productionRunId = requiredText(formData, "productionRunId", "Production run");
  const departureDate = requiredDate(formData, "departureDate", "Departure date");
  const eta = requiredDate(formData, "eta", "ETA");

  if (eta < departureDate) {
    throw new ValidationError("ETA must be on or after the departure date.");
  }

  return {
    carrier: requiredText(formData, "carrier", "Carrier"),
    departureDate,
    destination: requiredText(formData, "destination", "Destination"),
    eta,
    origin: requiredText(formData, "origin", "Origin"),
    productionRunId,
    projectId,
    scheduledShipAt: departureDate,
    shipmentNumber: requiredText(formData, "shipmentNumber", "Shipment ID").toUpperCase(),
    status: parseEnumValue(formData, "status", shipmentStatuses, "Status"),
    trackingNumber: requiredText(formData, "truckNumber", "Truck number"),
    truckNumber: requiredText(formData, "truckNumber", "Truck number").toUpperCase(),
    weightKg: parseInteger(formData, "weightKg", "Weight", 1),
  };
}

export async function createShipment(_state: ActionState, formData: FormData) {
  try {
    await prisma.shipment.create({
      data: shipmentInput(formData),
    });

    revalidatePath("/");
    revalidatePath("/shipments");
    return successState("Shipment created.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}

export async function updateShipmentStatus(id: string, _state: ActionState, formData: FormData) {
  try {
    const status = parseEnumValue(formData, "status", shipmentStatuses, "Status");

    await prisma.shipment.update({
      where: { id },
      data: {
        deliveredAt: status === "DELIVERED" || status === "INSTALLED" ? new Date() : null,
        status,
      },
    });

    revalidatePath("/");
    revalidatePath("/shipments");
    return successState("Shipment status updated.");
  } catch (error) {
    return errorState(messageFromError(error));
  }
}
