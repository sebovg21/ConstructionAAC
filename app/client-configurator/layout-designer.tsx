"use client";

import type { PointerEvent as ReactPointerEvent } from "react";
import { useMemo, useState, useTransition } from "react";
import { useActionState } from "react";
import { ActionState, initialActionState } from "@/lib/action-state";
import {
  kitchenStyleLabels,
  livingPreferenceLabels,
  standardApartmentTemplates,
  startModeLabels,
} from "@/lib/apartment-configurator";
import { Apartment3DViewer } from "./apartment-3d-viewer";

type CreateDesignAction = (state: ActionState, formData: FormData) => Promise<ActionState>;

type RoomType = "living" | "kitchen" | "bedroom" | "bathroom" | "balcony" | "storage";
type ExperienceMode = "CLIENT" | "FACTORY";
type LifestyleOptionId =
  | "OPEN_ENTERTAINING"
  | "WORK_FROM_HOME"
  | "PRIVATE_BEDROOMS"
  | "STORAGE_FOCUS"
  | "ACCESSIBLE_COMFORT"
  | "BALCONY_LIVING";

export type RoomBlock = {
  color: string;
  h: number;
  id: string;
  label: string;
  locked?: boolean;
  maxH?: number;
  maxW?: number;
  minH?: number;
  minW?: number;
  type: RoomType;
  w: number;
  x: number;
  y: number;
};

export type WallBlock = {
  h: number;
  id: string;
  label: string;
  locked?: boolean;
  orientation: "horizontal" | "vertical";
  w: number;
  x: number;
  y: number;
};

export type DoorOpening = {
  h: number;
  id: string;
  label: string;
  orientation: "horizontal" | "vertical";
  w: number;
  x: number;
  y: number;
};

const roomColors: Record<RoomType, string> = {
  balcony: "rgba(34, 197, 94, 0.24)",
  bathroom: "rgba(14, 165, 233, 0.26)",
  bedroom: "rgba(168, 85, 247, 0.24)",
  kitchen: "rgba(245, 158, 11, 0.24)",
  living: "rgba(103, 232, 249, 0.24)",
  storage: "rgba(148, 163, 184, 0.18)",
};

const cleanLayout: RoomBlock[] = [
  { color: roomColors.living, h: 34, id: "living", label: "Living", maxH: 42, maxW: 50, minH: 26, minW: 34, type: "living", w: 42, x: 6, y: 8 },
  { color: roomColors.kitchen, h: 20, id: "kitchen", label: "Kitchen", locked: true, type: "kitchen", w: 24, x: 50, y: 8 },
  { color: roomColors.bathroom, h: 18, id: "bathroom-1", label: "Bath", locked: true, type: "bathroom", w: 18, x: 76, y: 8 },
  { color: roomColors.bedroom, h: 28, id: "bedroom-1", label: "Bedroom", maxH: 34, maxW: 38, minH: 22, minW: 24, type: "bedroom", w: 32, x: 6, y: 48 },
  { color: roomColors.storage, h: 18, id: "storage", label: "Storage", maxH: 22, maxW: 24, minH: 12, minW: 14, type: "storage", w: 18, x: 40, y: 54 },
];

const cleanWalls: WallBlock[] = [
  { h: 72, id: "wall-core-1", label: "Core wall", locked: true, orientation: "vertical", w: 1.2, x: 49, y: 8 },
  { h: 1.2, id: "wall-sleep-1", label: "Sleep wall", orientation: "horizontal", w: 46, x: 6, y: 46 },
];

const basicLayout: RoomBlock[] = [
  { color: roomColors.living, h: 38, id: "living", label: "Living", maxH: 44, maxW: 50, minH: 30, minW: 36, type: "living", w: 44, x: 6, y: 8 },
  { color: roomColors.kitchen, h: 22, id: "kitchen", label: "Open Kitchen", locked: true, type: "kitchen", w: 28, x: 52, y: 8 },
  { color: roomColors.bathroom, h: 20, id: "bathroom-1", label: "Bath", locked: true, type: "bathroom", w: 18, x: 76, y: 34 },
  { color: roomColors.bedroom, h: 28, id: "bedroom-1", label: "Bedroom 1", maxH: 34, maxW: 36, minH: 22, minW: 24, type: "bedroom", w: 30, x: 6, y: 52 },
  { color: roomColors.bedroom, h: 28, id: "bedroom-2", label: "Bedroom 2", maxH: 34, maxW: 34, minH: 22, minW: 22, type: "bedroom", w: 28, x: 38, y: 52 },
  { color: roomColors.balcony, h: 10, id: "balcony", label: "Balcony", maxH: 14, maxW: 42, minH: 8, minW: 24, type: "balcony", w: 34, x: 52, y: 82 },
];

const basicWalls: WallBlock[] = [
  { h: 76, id: "wall-core-1", label: "Core wall", locked: true, orientation: "vertical", w: 1.2, x: 50, y: 8 },
  { h: 1.2, id: "wall-bedroom-1", label: "Bedroom wall", orientation: "horizontal", w: 60, x: 6, y: 50 },
  { h: 30, id: "wall-bed-divider", label: "Divider", orientation: "vertical", w: 1.2, x: 36, y: 52 },
  { h: 1.2, id: "wall-bath-1", label: "Service wall", locked: true, orientation: "horizontal", w: 26, x: 68, y: 32 },
];

const factoryModuleCatalog = {
  "AAC-BATH-A": {
    hours: 12,
    label: "Bathroom Pod A",
    unitCostCents: 950000,
    weightKg: 2200,
  },
  "AAC-FLOOR-A-3000": {
    hours: 1.5,
    label: "Floor Slab Module A",
    unitCostCents: 35000,
    weightKg: 900,
  },
  "AAC-KITCHEN-A": {
    hours: 15,
    label: "Kitchen Pod A",
    unitCostCents: 1200000,
    weightKg: 2500,
  },
  "AAC-PART-A-2400": {
    hours: 0.35,
    label: "Interior Partition Panel A",
    unitCostCents: 8500,
    weightKg: 260,
  },
  "AAC-WALL-A-3000": {
    hours: 0.5,
    label: "Exterior Wall Panel A",
    unitCostCents: 12000,
    weightKg: 450,
  },
  "AAC-WALL-B-3600": {
    hours: 0.7,
    label: "Exterior Wall Panel B",
    unitCostCents: 14500,
    weightKg: 520,
  },
} as const;

function cloneLayout(layout: RoomBlock[]) {
  return layout.map((room) => ({ ...room }));
}

function cloneWalls(walls: WallBlock[]) {
  return walls.map((wall) => ({ ...wall }));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function snapToModuleGrid(value: number) {
  return Math.round(value / 2) * 2;
}

function constrainedRoom(room: RoomBlock) {
  const minW = room.minW ?? (room.type === "bathroom" ? 16 : 12);
  const maxW = room.maxW ?? 60;
  const minH = room.minH ?? (room.type === "balcony" ? 8 : 10);
  const maxH = room.maxH ?? 48;
  const w = clamp(snapToModuleGrid(room.w), minW, Math.min(maxW, 99 - room.x));
  const h = clamp(snapToModuleGrid(room.h), minH, Math.min(maxH, 99 - room.y));

  return {
    ...room,
    h,
    w,
    x: clamp(snapToModuleGrid(room.x), 1, 99 - w),
    y: clamp(snapToModuleGrid(room.y), 1, 99 - h),
  };
}

function constrainedWall(wall: WallBlock) {
  const isHorizontal = wall.orientation === "horizontal";
  const w = isHorizontal ? clamp(snapToModuleGrid(wall.w), 12, 99 - wall.x) : wall.w;
  const h = isHorizontal ? wall.h : clamp(snapToModuleGrid(wall.h), 12, 99 - wall.y);

  return {
    ...wall,
    h,
    w,
    x: clamp(snapToModuleGrid(wall.x), 1, 99 - w),
    y: clamp(snapToModuleGrid(wall.y), 1, 99 - h),
  };
}

function roomArea(room: RoomBlock) {
  return Math.round((room.w * room.h) / 42);
}

function inferLivingPreference(livingArea: number) {
  if (livingArea >= 70) {
    return "LARGE" as const;
  }

  if (livingArea >= 45) {
    return "BALANCED" as const;
  }

  return "COMPACT" as const;
}

function inferKitchenStyle(kitchen: RoomBlock | undefined, living: RoomBlock | undefined) {
  if (!kitchen) {
    return "COMPACT" as const;
  }

  const kitchenArea = roomArea(kitchen);
  const touchesLiving =
    living &&
    Math.abs(kitchen.x - (living.x + living.w)) <= 5 &&
    Math.abs(kitchen.y - living.y) <= 16;

  if (kitchenArea <= 24) {
    return "COMPACT" as const;
  }

  return touchesLiving ? ("OPEN" as const) : ("CLOSED" as const);
}

function nextRoomNumber(rooms: RoomBlock[], type: RoomType) {
  return rooms.filter((room) => room.type === type).length + 1;
}

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-US", {
    currency: "EUR",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(cents / 100);
}

function formatDecimal(value: number, digits = 1) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

function placeRoom(room: RoomBlock, update: Partial<RoomBlock>) {
  return {
    ...room,
    ...update,
    h: snapToModuleGrid(update.h ?? room.h),
    w: snapToModuleGrid(update.w ?? room.w),
    x: snapToModuleGrid(update.x ?? room.x),
    y: snapToModuleGrid(update.y ?? room.y),
  };
}

function arrangeRoomsInHouse(rooms: RoomBlock[]) {
  const living = rooms.find((room) => room.type === "living");
  const kitchen = rooms.find((room) => room.type === "kitchen");
  const bathrooms = rooms.filter((room) => room.type === "bathroom");
  const bedrooms = rooms.filter((room) => room.type === "bedroom");
  const storageRooms = rooms.filter((room) => room.type === "storage");
  const balconies = rooms.filter((room) => room.type === "balcony");
  const arranged: RoomBlock[] = [];

  const livingWidth = living ? clamp(snapToModuleGrid(living.w), 36, 50) : 44;
  const livingHeight = living ? clamp(snapToModuleGrid(living.h), 30, 42) : 38;
  const kitchenWidth = kitchen ? clamp(snapToModuleGrid(kitchen.w), 24, 30) : 28;
  const kitchenHeight = kitchen ? clamp(snapToModuleGrid(kitchen.h), 20, 24) : 22;

  if (living) {
    arranged.push(
      placeRoom(living, {
        h: livingHeight,
        w: livingWidth,
        x: 6,
        y: 8,
      }),
    );
  }

  if (kitchen) {
    arranged.push(
      placeRoom(kitchen, {
        h: kitchenHeight,
        w: kitchenWidth,
        x: clamp(livingWidth + 8, 52, 94 - kitchenWidth),
        y: 8,
      }),
    );
  }

  bathrooms.forEach((bathroom, index) => {
    const accessible = bathroom.label.toLowerCase().includes("accessible");
    arranged.push(
      placeRoom(bathroom, {
        h: accessible ? 22 : 20,
        w: accessible ? 22 : 18,
        x: accessible ? 72 : 76,
        y: 34 + index * 22,
      }),
    );
  });

  const bedroomCount = bedrooms.length;
  bedrooms.forEach((bedroom, index) => {
    const compactGrid = bedroomCount >= 4;
    const threeAcross = bedroomCount === 3;
    const column = compactGrid ? index % 2 : index;
    const row = compactGrid ? Math.floor(index / 2) : 0;
    const width = compactGrid ? 28 : threeAcross ? 22 : bedroomCount === 1 ? 34 : 30;
    const height = compactGrid ? 18 : threeAcross ? 24 : clamp(snapToModuleGrid(bedroom.h), 24, 30);
    const x = compactGrid ? 6 + column * 32 : 6 + column * (width + 2);
    const y = compactGrid ? 52 + row * 22 : 56;

    arranged.push(
      placeRoom(bedroom, {
        h: height,
        minH: compactGrid ? 18 : bedroom.minH,
        minW: threeAcross ? 20 : bedroom.minW,
        w: width,
        x,
        y,
      }),
    );
  });

  storageRooms.forEach((storage, index) => {
    arranged.push(
      placeRoom(storage, {
        h: storage.label.toLowerCase().includes("work") ? 16 : 18,
        w: storage.label.toLowerCase().includes("work") ? 22 : 20,
        x: 52,
        y: 34 + index * 18,
      }),
    );
  });

  balconies.forEach((balcony, index) => {
    arranged.push(
      placeRoom(balcony, {
        h: 10,
        w: bedroomCount >= 4 ? 26 : clamp(snapToModuleGrid(balcony.w), 30, 40),
        x: bedroomCount >= 4 ? 68 : 52,
        y: bedroomCount >= 4 ? 82 : 88,
      }),
    );
  });

  return arranged;
}

function generateStructuralWalls(rooms: RoomBlock[]) {
  const living = rooms.find((room) => room.type === "living");
  const kitchen = rooms.find((room) => room.type === "kitchen");
  const bathrooms = rooms.filter((room) => room.type === "bathroom");
  const bedrooms = rooms.filter((room) => room.type === "bedroom").sort((a, b) => a.y - b.y || a.x - b.x);
  const storage = rooms.find((room) => room.type === "storage");
  const walls: WallBlock[] = [];

  if (living && kitchen) {
    const x = living.x + living.w + 0.4;
    walls.push({
      h: Math.max(living.h, kitchen.h),
      id: "wall-core-1",
      label: "Living / kitchen wall",
      locked: true,
      orientation: "vertical",
      w: 1.2,
      x,
      y: Math.min(living.y, kitchen.y),
    });
  }

  if (bedrooms.length > 0) {
    const topBedroomY = Math.min(...bedrooms.map((room) => room.y));
    const bedroomEnd = Math.max(...bedrooms.map((room) => room.x + room.w));
    walls.push({
      h: 1.2,
      id: "wall-bedroom-1",
      label: "Bedroom zone wall",
      orientation: "horizontal",
      w: bedroomEnd - 6,
      x: 6,
      y: topBedroomY - 2,
    });

    bedrooms.forEach((bedroom, index) => {
      const next = bedrooms[index + 1];

      if (!next || next.y !== bedroom.y) {
        return;
      }

      walls.push({
        h: Math.min(bedroom.h, next.h),
        id: `wall-bed-divider-${index + 1}`,
        label: `Bedroom divider ${index + 1}`,
        orientation: "vertical",
        w: 1.2,
        x: bedroom.x + bedroom.w + 0.4,
        y: bedroom.y,
      });
    });
  }

  bathrooms.forEach((bathroom, index) => {
    walls.push({
      h: 1.2,
      id: `wall-bath-${index + 1}`,
      label: index === 0 ? "Service wall" : `Bath wall ${index + 1}`,
      locked: index === 0,
      orientation: "horizontal",
      w: bathroom.w,
      x: bathroom.x,
      y: bathroom.y - 2,
    });
  });

  if (storage) {
    walls.push({
      h: 1.2,
      id: "wall-storage-1",
      label: `${storage.label} wall`,
      orientation: "horizontal",
      w: storage.w,
      x: storage.x,
      y: storage.y - 2,
    });
  }

  return walls;
}

const lifestyleOptions: Array<{
  description: string;
  id: LifestyleOptionId;
  label: string;
}> = [
  {
    description: "Bigger shared area, open kitchen, strong sales feeling.",
    id: "OPEN_ENTERTAINING",
    label: "Open entertaining",
  },
  {
    description: "Keeps a small work zone without changing the factory core.",
    id: "WORK_FROM_HOME",
    label: "Work from home",
  },
  {
    description: "Prioritizes larger bedrooms and calmer private space.",
    id: "PRIVATE_BEDROOMS",
    label: "Private bedrooms",
  },
  {
    description: "Adds practical storage while preserving standard modules.",
    id: "STORAGE_FOCUS",
    label: "Storage focus",
  },
  {
    description: "Wider circulation and a larger bathroom/service zone.",
    id: "ACCESSIBLE_COMFORT",
    label: "Accessible comfort",
  },
  {
    description: "Keeps the apartment compact but makes outdoor space visible.",
    id: "BALCONY_LIVING",
    label: "Balcony living",
  },
];

export function LayoutDesigner({
  action,
  connected,
}: {
  action: CreateDesignAction;
  connected: boolean;
}) {
  const [state, formAction] = useActionState(action, initialActionState);
  const [isPending, startTransition] = useTransition();
  const [experienceMode, setExperienceMode] = useState<ExperienceMode>("CLIENT");
  const [selectedLifestyle, setSelectedLifestyle] = useState<LifestyleOptionId>("OPEN_ENTERTAINING");
  const [startMode, setStartMode] = useState<"BASIC_LAYOUT" | "CLEAN">("BASIC_LAYOUT");
  const [rooms, setRooms] = useState(() => arrangeRoomsInHouse(cloneLayout(basicLayout)));
  const [walls, setWalls] = useState(() => generateStructuralWalls(arrangeRoomsInHouse(cloneLayout(basicLayout))));
  const [doors, setDoors] = useState<DoorOpening[]>([]);
  const [activeDoorWallId, setActiveDoorWallId] = useState<string | null>(null);
  const [doorPositions, setDoorPositions] = useState<Record<string, number>>({});
  const isFactoryMode = experienceMode === "FACTORY";

  const inference = useMemo(() => {
    const bedrooms = rooms.filter((room) => room.type === "bedroom");
    const bathrooms = rooms.filter((room) => room.type === "bathroom");
    const living = rooms.find((room) => room.type === "living");
    const kitchen = rooms.find((room) => room.type === "kitchen");
    const balcony = rooms.some((room) => room.type === "balcony");
    const desiredAreaSqm = clamp(
      rooms.filter((room) => room.type !== "balcony").reduce((total, room) => total + roomArea(room), 0),
      25,
      130,
    );
    const livingArea = living ? roomArea(living) : 0;

    return {
      balcony,
      bathroomCount: clamp(bathrooms.length, 1, 3),
      bedroomCount: clamp(bedrooms.length, 0, 4),
      desiredAreaSqm,
      kitchenStyle: inferKitchenStyle(kitchen, living),
      livingPreference: inferLivingPreference(livingArea),
    };
  }, [rooms]);

  const factoryImpact = useMemo(() => {
    const scoredTemplates = standardApartmentTemplates
      .map((template) => {
        const areaDifference = Math.abs(template.targetAreaSqm - inference.desiredAreaSqm);
        const areaScore = Math.max(0, 30 - areaDifference);
        const bedroomScore = Math.max(0, 22 - Math.abs(template.bedroomCount - inference.bedroomCount) * 11);
        const bathroomScore = Math.max(0, 14 - Math.abs(template.bathroomCount - inference.bathroomCount) * 7);
        const kitchenScore = template.kitchenStyle === inference.kitchenStyle ? 12 : 3;
        const livingScore = template.livingPreference === inference.livingPreference ? 10 : 3;
        const balconyScore = template.balcony === inference.balcony ? 6 : 0;
        const withinRangeBonus =
          inference.desiredAreaSqm >= template.minAreaSqm && inference.desiredAreaSqm <= template.maxAreaSqm ? 8 : 0;

        return {
          score: Math.max(
            0,
            Math.min(
              100,
              Math.round(areaScore + bedroomScore + bathroomScore + kitchenScore + livingScore + balconyScore + withinRangeBonus),
            ),
          ),
          template,
        };
      })
      .sort((a, b) => b.score - a.score);

    const bestMatch = scoredTemplates[0];
    const templateModules = bestMatch.template.modules;
    const customInteriorWallLength = walls.reduce(
      (total, wall) => total + (wall.orientation === "horizontal" ? wall.w : wall.h),
      0,
    );
    const customWallPressure = Math.max(0, Math.round((customInteriorWallLength - 110) / 18));
    const doorPressure = Math.max(0, doors.length - 2);
    const takeoff = {
      "AAC-BATH-A": Math.max(templateModules["AAC-BATH-A"] ?? 0, inference.bathroomCount),
      "AAC-FLOOR-A-3000": Math.max(templateModules["AAC-FLOOR-A-3000"] ?? 0, Math.ceil(inference.desiredAreaSqm / 8.5)),
      "AAC-KITCHEN-A": Math.max(templateModules["AAC-KITCHEN-A"] ?? 0, 1),
      "AAC-PART-A-2400": Math.max(
        templateModules["AAC-PART-A-2400"] ?? 0,
        Math.ceil(customInteriorWallLength / 12) + inference.bedroomCount + doorPressure,
      ),
      "AAC-WALL-A-3000": Math.max(
        templateModules["AAC-WALL-A-3000"] ?? 0,
        Math.ceil(inference.desiredAreaSqm / 5.4) + customWallPressure,
      ),
      "AAC-WALL-B-3600": Math.max(templateModules["AAC-WALL-B-3600"] ?? 0, inference.desiredAreaSqm > 86 ? 2 : 0),
    };

    const moduleRows = Object.entries(takeoff)
      .filter(([, quantity]) => quantity > 0)
      .map(([sku, quantity]) => {
        const module = factoryModuleCatalog[sku as keyof typeof factoryModuleCatalog];
        return {
          costCents: module.unitCostCents * quantity,
          hours: module.hours * quantity,
          label: module.label,
          quantity,
          sku,
          weightKg: module.weightKg * quantity,
        };
      });

    const totalCostCents = moduleRows.reduce((total, row) => total + row.costCents, 0);
    const totalHours = moduleRows.reduce((total, row) => total + row.hours, 0);
    const totalWeightKg = moduleRows.reduce((total, row) => total + row.weightKg, 0);
    const customComplexity = Math.min(28, Math.max(0, (walls.length - 4) * 4 + doors.length * 2 + customWallPressure * 2));
    const standardizationScore = Math.max(0, Math.min(100, bestMatch.score - customComplexity));
    const warnings = [
      inference.bathroomCount < 1 ? "Add at least one bathroom pod before estimating." : null,
      standardizationScore < 62 ? "Low standardization: this layout may require design review." : null,
      doors.length > 4 ? "Many door openings may reduce panel repeatability." : null,
      customInteriorWallLength > 170 ? "High custom partition length: check interior panel demand." : null,
      inference.desiredAreaSqm > bestMatch.template.maxAreaSqm
        ? `Area is above ${bestMatch.template.name}'s standard range.`
        : null,
      walls.some((wall) => (wall.orientation === "horizontal" ? wall.w : wall.h) < 16)
        ? "One or more walls are very short; merge or remove if not intentional."
        : null,
    ].filter(Boolean) as string[];

    return {
      bestMatch,
      moduleRows,
      standardizationScore,
      totalCostCents,
      totalHours,
      totalWeightKg,
      warnings,
    };
  }, [doors, inference, walls]);

  function commitHousePlan(nextRooms: RoomBlock[]) {
    const arrangedRooms = arrangeRoomsInHouse(nextRooms);

    setRooms(arrangedRooms);
    setWalls(generateStructuralWalls(arrangedRooms));
    setDoors([]);
    setActiveDoorWallId(null);
    setDoorPositions({});
  }

  function resetLayout(mode: "BASIC_LAYOUT" | "CLEAN") {
    setStartMode(mode);
    setSelectedLifestyle("OPEN_ENTERTAINING");
    commitHousePlan(cloneLayout(mode === "BASIC_LAYOUT" ? basicLayout : cleanLayout));
  }

  function updateRoom(id: string, update: Partial<RoomBlock>) {
    const nextRooms = rooms.map((room) => {
        if (room.id !== id || room.locked) {
          return room;
        }

        return constrainedRoom({ ...room, ...update });
      });

    commitHousePlan(nextRooms);
  }

  function updateWall(id: string, update: Partial<WallBlock>) {
    setWalls((current) =>
      current.map((wall) => {
        if (wall.id !== id || wall.locked) {
          return wall;
        }

        return constrainedWall({ ...wall, ...update });
      }),
    );
  }

  function setLivingVariant(variant: "COMPACT" | "BALANCED" | "LARGE") {
    const dimensions = {
      BALANCED: { h: 38, w: 44 },
      COMPACT: { h: 32, w: 38 },
      LARGE: { h: 42, w: 50 },
    }[variant];

    updateRoom("living", dimensions);
  }

  function setBedroomVariant(variant: "STANDARD" | "LARGE") {
    commitHousePlan(
      rooms.map((room) => {
        if (room.type !== "bedroom" || room.locked) {
          return room;
        }

        return constrainedRoom({
          ...room,
          h: variant === "LARGE" ? 32 : 28,
          w: variant === "LARGE" ? Math.min((room.maxW ?? 36), room.w + 4) : room.id === "bedroom-2" ? 28 : 30,
        });
      }),
    );
  }

  function setKitchenVariant(variant: "OPEN" | "CLOSED") {
    commitHousePlan(
      rooms.map((room) =>
        room.id === "kitchen"
          ? {
              ...room,
              label: variant === "OPEN" ? "Open Kitchen" : "Kitchen",
              w: variant === "OPEN" ? 28 : 24,
            }
          : room,
      ),
    );
  }

  function applyLifestyleOption(option: LifestyleOptionId) {
    setSelectedLifestyle(option);

    if (option === "OPEN_ENTERTAINING") {
      commitHousePlan(
        rooms.map((room) => {
          if (room.id === "living") {
            return { ...room, h: 42, w: 50 };
          }

          if (room.id === "kitchen") {
            return { ...room, label: "Open Kitchen", w: 28 };
          }

          return room;
        }),
      );
      return;
    }

    if (option === "WORK_FROM_HOME") {
      commitHousePlan(
        rooms.map((room) =>
          room.id === "living"
            ? {
                ...room,
                h: 38,
                w: 44,
              }
            : room.type === "storage"
              ? constrainedRoom({
                  ...room,
                  h: 20,
                  label: "Work Nook",
                  w: 22,
                })
              : room,
        ),
      );
      return;
    }

    if (option === "PRIVATE_BEDROOMS") {
      commitHousePlan(
        rooms.map((room) => {
          if (room.id === "living") {
            return { ...room, h: 38, w: 44 };
          }

          if (room.type !== "bedroom" || room.locked) {
            return room;
          }

          return constrainedRoom({
            ...room,
            h: 32,
            w: Math.min(room.maxW ?? 36, room.w + 4),
          });
        }),
      );
      return;
    }

    if (option === "STORAGE_FOCUS") {
      commitHousePlan(
        rooms.map((room) =>
          room.id === "living"
            ? {
                ...room,
                h: 32,
                w: 38,
              }
            : room.type === "storage"
              ? constrainedRoom({
                  ...room,
                  h: 22,
                  label: "Storage",
                  w: 24,
                })
              : room,
        ),
      );
      return;
    }

    if (option === "ACCESSIBLE_COMFORT") {
      commitHousePlan(
        rooms.map((room) =>
          room.id === "living"
            ? {
                ...room,
                h: 38,
                w: 44,
              }
            : room.type === "bathroom"
              ? constrainedRoom({
                  ...room,
                  h: 22,
                  label: "Accessible Bath",
                  w: 22,
                })
              : room,
        ),
      );
      return;
    }

    const nextRooms = rooms.some((room) => room.type === "balcony")
      ? rooms.map((room) =>
          room.id === "living"
            ? {
                ...room,
                h: 38,
                w: 44,
              }
            : room.type === "balcony"
              ? constrainedRoom({
                  ...room,
                  h: 12,
                  w: 40,
                })
              : room,
        )
      : [
          ...rooms.map((room) =>
            room.id === "living"
              ? {
                  ...room,
                  h: 38,
                  w: 44,
                }
              : room,
          ),
          {
            color: roomColors.balcony,
            h: 12,
            id: "balcony",
            label: "Balcony",
            maxH: 14,
            maxW: 42,
            minH: 8,
            minW: 24,
            type: "balcony" as const,
            w: 40,
            x: 52,
            y: 84,
          },
        ];

    commitHousePlan(nextRooms);
  }

  function addRoom(type: RoomType) {
    if (type === "balcony" && rooms.some((room) => room.type === "balcony")) {
      commitHousePlan(
        rooms.map((room) =>
          room.type === "balcony"
            ? {
                ...room,
                h: 12,
                w: 40,
              }
            : room,
        ),
      );
      return;
    }

    const number = nextRoomNumber(rooms, type);
    const id = `${type}-${number}`;
    const labels: Record<RoomType, string> = {
      balcony: "Balcony",
      bathroom: `Bath ${number}`,
      bedroom: `Bedroom ${number}`,
      kitchen: "Kitchen",
      living: "Living",
      storage: "Storage",
    };

    commitHousePlan([
      ...rooms,
      {
        color: roomColors[type],
        h: type === "balcony" ? 10 : type === "bathroom" ? 18 : 24,
        id,
        label: labels[type],
        maxH: type === "balcony" ? 14 : type === "bathroom" ? 22 : 34,
        maxW: type === "balcony" ? 42 : type === "bathroom" ? 22 : 38,
        minH: type === "balcony" ? 8 : type === "bathroom" ? 16 : 18,
        minW: type === "balcony" ? 24 : type === "bathroom" ? 16 : 20,
        type,
        w: type === "balcony" ? 32 : type === "bathroom" ? 18 : 28,
        x: 6,
        y: 8,
      },
    ]);
  }

  function removeRoom(id: string) {
    commitHousePlan(rooms.filter((room) => room.id !== id || room.locked));
  }

  function addWall(orientation: "horizontal" | "vertical") {
    const number = walls.length + 1;

    setWalls((current) => [
      ...current,
      {
        h: orientation === "horizontal" ? 1.2 : 34,
        id: `wall-${number}`,
        label: `Partition ${number}`,
        orientation,
        w: orientation === "horizontal" ? 42 : 1.2,
        x: clamp(14 + number * 5, 4, 88),
        y: clamp(18 + number * 6, 4, 88),
      },
    ]);
  }

  function removeWall(id: string) {
    setWalls((current) => current.filter((wall) => wall.id !== id || wall.locked));
    setActiveDoorWallId((current) => (current === id ? null : current));
    setDoorPositions((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function startDoorPlacement(wall: WallBlock) {
    if (wall.locked) {
      return;
    }

    setActiveDoorWallId(wall.id);
    setDoorPositions((current) => ({
      ...current,
      [wall.id]: current[wall.id] ?? 0.5,
    }));
  }

  function splitWallForDoor(wall: WallBlock) {
    if (wall.locked) {
      return;
    }

    const gap = wall.orientation === "horizontal" ? 10 : 12;
    const trim = 1.2;
    const wallLength = wall.orientation === "horizontal" ? wall.w : wall.h;

    if (wallLength < gap + 14) {
      return;
    }

    const desiredCenter = wallLength * (doorPositions[wall.id] ?? 0.5);
    const doorStart = clamp(desiredCenter - gap / 2, 4, wallLength - gap - 4);
    const firstLength = doorStart;
    const secondLength = wallLength - gap - firstLength;
    const doorId = `door-${Date.now()}`;
    const leftOrTopId = `${wall.id}-a-${Date.now()}`;
    const rightOrBottomId = `${wall.id}-b-${Date.now()}`;

    const splitWalls: WallBlock[] =
      wall.orientation === "horizontal"
        ? [
            {
              ...wall,
              id: leftOrTopId,
              label: `${wall.label} L`,
              w: Math.max(4, firstLength - trim),
            },
            {
              ...wall,
              id: rightOrBottomId,
              label: `${wall.label} R`,
              w: Math.max(4, secondLength - trim),
              x: wall.x + firstLength + gap + trim,
            },
          ]
        : [
            {
              ...wall,
              h: Math.max(4, firstLength - trim),
              id: leftOrTopId,
              label: `${wall.label} T`,
            },
            {
              ...wall,
              h: Math.max(4, secondLength - trim),
              id: rightOrBottomId,
              label: `${wall.label} B`,
              y: wall.y + firstLength + gap + trim,
            },
          ];

    const door: DoorOpening =
      wall.orientation === "horizontal"
        ? {
            h: 5,
            id: doorId,
            label: "Door opening",
            orientation: wall.orientation,
            w: gap,
            x: wall.x + firstLength,
            y: wall.y - 2,
          }
        : {
            h: gap,
            id: doorId,
            label: "Door opening",
            orientation: wall.orientation,
            w: 5,
            x: wall.x - 2,
            y: wall.y + firstLength,
          };

    setWalls((current) => current.flatMap((candidate) => (candidate.id === wall.id ? splitWalls : [candidate])));
    setDoors((current) => [...current, door]);
    setActiveDoorWallId(null);
    setDoorPositions((current) => {
      const next = { ...current };
      delete next[wall.id];
      return next;
    });
  }

  function removeDoor(id: string) {
    setDoors((current) => current.filter((door) => door.id !== id));
  }

  function resizeRoomFromCorner(
    event: ReactPointerEvent,
    room: RoomBlock,
    canvas: HTMLElement,
  ) {
    if (room.locked) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const bounds = canvas.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const originalW = room.w;
    const originalH = room.h;

    function resizeRoom(moveEvent: PointerEvent) {
      const deltaX = ((moveEvent.clientX - startX) / bounds.width) * 100;
      const deltaY = ((moveEvent.clientY - startY) / bounds.height) * 100;
      updateRoom(room.id, {
        h: clamp(originalH + deltaY, 10, 99 - room.y),
        w: clamp(originalW + deltaX, 12, 99 - room.x),
      });
    }

    function stopResizing() {
      window.removeEventListener("pointermove", resizeRoom);
      window.removeEventListener("pointerup", stopResizing);
    }

    window.addEventListener("pointermove", resizeRoom);
    window.addEventListener("pointerup", stopResizing);
  }

  function resizeWallFromEnd(
    event: ReactPointerEvent,
    wall: WallBlock,
    canvas: HTMLElement,
  ) {
    if (wall.locked) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const bounds = canvas.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const originalW = wall.w;
    const originalH = wall.h;

    function resizeWall(moveEvent: PointerEvent) {
      const deltaX = ((moveEvent.clientX - startX) / bounds.width) * 100;
      const deltaY = ((moveEvent.clientY - startY) / bounds.height) * 100;
      updateWall(wall.id, {
        h: wall.orientation === "vertical" ? clamp(originalH + deltaY, 12, 99 - wall.y) : wall.h,
        w: wall.orientation === "horizontal" ? clamp(originalW + deltaX, 12, 99 - wall.x) : wall.w,
      });
    }

    function stopResizing() {
      window.removeEventListener("pointermove", resizeWall);
      window.removeEventListener("pointerup", stopResizing);
    }

    window.addEventListener("pointermove", resizeWall);
    window.addEventListener("pointerup", stopResizing);
  }

  function moveDoorMarker(
    event: ReactPointerEvent,
    wall: WallBlock,
    canvas: HTMLElement,
  ) {
    if (wall.locked) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const bounds = canvas.getBoundingClientRect();
    const wallLength = wall.orientation === "horizontal" ? wall.w : wall.h;
    const gap = wall.orientation === "horizontal" ? 10 : 12;
    const minRatio = Math.min(0.45, Math.max(0.08, (gap / 2 + 4) / wallLength));
    const maxRatio = 1 - minRatio;

    function updateMarker(moveEvent: PointerEvent) {
      const pointerPosition =
        wall.orientation === "horizontal"
          ? ((moveEvent.clientX - bounds.left) / bounds.width) * 100 - wall.x
          : ((moveEvent.clientY - bounds.top) / bounds.height) * 100 - wall.y;
      const ratio = clamp(pointerPosition / wallLength, minRatio, maxRatio);

      setDoorPositions((current) => ({
        ...current,
        [wall.id]: ratio,
      }));
    }

    function stopMovingMarker() {
      window.removeEventListener("pointermove", updateMarker);
      window.removeEventListener("pointerup", stopMovingMarker);
    }

    updateMarker(event.nativeEvent);
    window.addEventListener("pointermove", updateMarker);
    window.addEventListener("pointerup", stopMovingMarker);
  }

  function submitForm(formData: FormData) {
    startTransition(() => {
      formAction(formData);
    });
  }

  return (
    <form action={submitForm} className="designer-shell mt-8">
      <div className="designer-client-fields">
        <label>
          Customer Name
          <input name="customerName" required placeholder="Anna Meyer" />
        </label>
        <label>
          Customer Email
          <input name="customerEmail" type="email" placeholder="anna@example.com" />
        </label>
        <label className="module-form-wide">
          Project Name
          <input name="projectName" required placeholder="Apartment personalization request" />
        </label>
      </div>

      <input name="startMode" type="hidden" value={startMode} />
      <input name="desiredAreaSqm" type="hidden" value={inference.desiredAreaSqm} />
      <input name="bedroomCount" type="hidden" value={inference.bedroomCount} />
      <input name="bathroomCount" type="hidden" value={inference.bathroomCount} />
      <input name="kitchenStyle" type="hidden" value={inference.kitchenStyle} />
      <input name="livingPreference" type="hidden" value={inference.livingPreference} />
      {inference.balcony ? <input name="balcony" type="hidden" value="on" /> : null}
      <input
        name="notes"
        type="hidden"
        value={`Client layout canvas: ${rooms
          .map((room) => `${room.label} ${roomArea(room)} sqm at ${Math.round(room.x)},${Math.round(room.y)}`)
          .join("; ")}. Walls: ${walls
          .map((wall) => `${wall.label} ${wall.orientation} at ${Math.round(wall.x)},${Math.round(wall.y)}`)
          .join("; ")}. Doors: ${doors
          .map((door) => `${door.label} ${door.orientation} at ${Math.round(door.x)},${Math.round(door.y)}`)
          .join("; ")}`}
      />

      <section className="designer-client-intro">
        <div>
          <p className="text-sm text-cyan-200">Client apartment configurator</p>
          <h3>Personalize the feeling, keep the building system standard.</h3>
          <p>
            Clients choose lifestyle priorities and a starting layout. ConstructionIQ translates those choices into the closest
            approved AAC apartment family, module takeoff, and factory impact.
          </p>
        </div>
        <div className="designer-mode-switch" aria-label="Configurator mode">
          <button
            className={experienceMode === "CLIENT" ? "designer-segment-active" : ""}
            type="button"
            onClick={() => setExperienceMode("CLIENT")}
          >
            Client View
          </button>
          <button
            className={experienceMode === "FACTORY" ? "designer-segment-active" : ""}
            type="button"
            onClick={() => setExperienceMode("FACTORY")}
          >
            Factory View
          </button>
        </div>
      </section>

      <div className="designer-toolbar">
        <div>
          <p className="text-sm text-slate-400">Apartment starting point</p>
          <div className="designer-segmented mt-2">
            <button
              className={startMode === "BASIC_LAYOUT" ? "designer-segment-active" : ""}
              type="button"
              onClick={() => resetLayout("BASIC_LAYOUT")}
            >
              Basic layout
            </button>
            <button
              className={startMode === "CLEAN" ? "designer-segment-active" : ""}
              type="button"
              onClick={() => resetLayout("CLEAN")}
            >
              Clean
            </button>
          </div>
        </div>
        {isFactoryMode ? (
          <div className="designer-add-actions">
            <button type="button" onClick={() => addRoom("bedroom")}>
              + Bedroom
            </button>
            <button type="button" onClick={() => addRoom("bathroom")}>
              + Bath
            </button>
            <button type="button" onClick={() => addRoom("balcony")}>
              + Balcony
            </button>
            <button type="button" onClick={() => addWall("horizontal")}>
              + Wall
            </button>
            <button type="button" onClick={() => addWall("vertical")}>
              + Vertical Wall
            </button>
          </div>
        ) : null}
      </div>

      {experienceMode === "CLIENT" ? (
        <section className="designer-lifestyle-panel">
          <div>
            <p className="text-sm text-cyan-200">Choose the apartment feeling</p>
            <p className="mt-2 text-sm text-slate-300">
              These are guided choices, not blank-canvas drafting. Each option stays inside buildable module ranges.
            </p>
          </div>
          <div className="designer-lifestyle-grid">
            {lifestyleOptions.map((option) => (
              <button
                className={selectedLifestyle === option.id ? "designer-lifestyle-card designer-lifestyle-card-active" : "designer-lifestyle-card"}
                key={option.id}
                type="button"
                onClick={() => applyLifestyleOption(option.id)}
              >
                <strong>{option.label}</strong>
                <span>{option.description}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <section className="designer-guided-controls">
        <div>
          <p className="text-sm text-cyan-200">{isFactoryMode ? "Guided customization" : "Fine tune within limits"}</p>
          <p className="mt-2 text-sm text-slate-300">
            {isFactoryMode
              ? "Customer choices stay inside factory-safe apartment ranges. Service cores and plumbing zones are locked."
              : "Adjust the main apartment preferences without moving technical walls or service cores."}
          </p>
        </div>
        <div className="designer-guided-row">
          <span>Living room</span>
          <button type="button" onClick={() => setLivingVariant("COMPACT")}>
            Compact
          </button>
          <button type="button" onClick={() => setLivingVariant("BALANCED")}>
            Balanced
          </button>
          <button type="button" onClick={() => setLivingVariant("LARGE")}>
            Large
          </button>
        </div>
        <div className="designer-guided-row">
          <span>Bedrooms</span>
          <button type="button" onClick={() => setBedroomVariant("STANDARD")}>
            Standard
          </button>
          <button type="button" onClick={() => setBedroomVariant("LARGE")}>
            Larger
          </button>
        </div>
        <div className="designer-guided-row">
          <span>Kitchen</span>
          <button type="button" onClick={() => setKitchenVariant("OPEN")}>
            Open
          </button>
          <button type="button" onClick={() => setKitchenVariant("CLOSED")}>
            Closed
          </button>
        </div>
      </section>

      <Apartment3DViewer
        areaSqm={inference.desiredAreaSqm}
        doors={doors}
        presentationMode={experienceMode === "CLIENT"}
        rooms={rooms}
        walls={walls}
      />

      {experienceMode === "CLIENT" ? (
        <section className="designer-client-summary">
          <div className="designer-factory-impact-header">
            <div>
              <p className="text-sm text-cyan-200">Standard design match</p>
              <h3>{factoryImpact.bestMatch.template.name}</h3>
              <p className="mt-2 text-sm text-slate-300">
                This request is being interpreted as a standard apartment family, not a one-off custom build.
              </p>
            </div>
            <span
              className={
                factoryImpact.standardizationScore >= 78
                  ? "capacity-warning capacity-warning-under"
                  : factoryImpact.standardizationScore >= 62
                    ? "capacity-warning capacity-warning-near"
                    : "capacity-warning capacity-warning-over"
              }
            >
              {factoryImpact.standardizationScore >= 78
                ? "Factory friendly"
                : factoryImpact.standardizationScore >= 62
                  ? "Needs review"
                  : "Too custom"}
            </span>
          </div>
          <div className="designer-client-summary-grid">
            <div>
              <dt>Match</dt>
              <dd>{factoryImpact.bestMatch.score}%</dd>
            </div>
            <div>
              <dt>Standardization</dt>
              <dd>{factoryImpact.standardizationScore}%</dd>
            </div>
            <div>
              <dt>Interpreted Area</dt>
              <dd>{inference.desiredAreaSqm} sqm</dd>
            </div>
            <div>
              <dt>Layout</dt>
              <dd>
                {inference.bedroomCount} bed / {inference.bathroomCount} bath
              </dd>
            </div>
          </div>
          <button className="designer-secondary-action" type="button" onClick={() => setExperienceMode("FACTORY")}>
            Open Factory View
          </button>
        </section>
      ) : (
        <section className="designer-factory-impact">
        <div className="designer-factory-impact-header">
          <div>
            <p className="text-sm text-cyan-200">Live Factory Impact</p>
            <h3>{factoryImpact.bestMatch.template.name}</h3>
            <p className="mt-2 text-sm text-slate-300">
              {factoryImpact.bestMatch.score}% template match · {factoryImpact.standardizationScore}% standardization
            </p>
          </div>
          <span
            className={
              factoryImpact.standardizationScore >= 78
                ? "capacity-warning capacity-warning-under"
                : factoryImpact.standardizationScore >= 62
                  ? "capacity-warning capacity-warning-near"
                  : "capacity-warning capacity-warning-over"
            }
          >
            {factoryImpact.standardizationScore >= 78
              ? "Factory friendly"
              : factoryImpact.standardizationScore >= 62
                ? "Review layout"
                : "High customization"}
          </span>
        </div>

        <div className="designer-factory-kpis">
          <div>
            <dt>Module Cost</dt>
            <dd>{formatCurrency(factoryImpact.totalCostCents)}</dd>
          </div>
          <div>
            <dt>Weight</dt>
            <dd>{formatDecimal(factoryImpact.totalWeightKg / 1000, 1)} t</dd>
          </div>
          <div>
            <dt>Factory Hours</dt>
            <dd>{formatDecimal(factoryImpact.totalHours, 1)} h</dd>
          </div>
          <div>
            <dt>Openings</dt>
            <dd>{doors.length}</dd>
          </div>
        </div>

        <div className="designer-factory-takeoff">
          {factoryImpact.moduleRows.map((row) => (
            <div key={row.sku}>
              <span>
                <strong>{row.label}</strong>
                <small>{row.sku}</small>
              </span>
              <b>{row.quantity}</b>
            </div>
          ))}
        </div>

        {factoryImpact.warnings.length > 0 ? (
          <div className="designer-factory-warnings">
            {factoryImpact.warnings.map((warning) => (
              <p key={warning}>{warning}</p>
            ))}
          </div>
        ) : (
          <p className="designer-factory-clear">No blocking design warnings. This layout is ready for standard matching.</p>
        )}
      </section>
      )}

      <section className="designer-plan-editor">
        <div>
          <p className="text-sm text-cyan-200">{isFactoryMode ? "2D control surface" : "Apartment plan preview"}</p>
          <p className="mt-2 text-sm text-slate-300">
            {isFactoryMode
              ? "Move spaces and partition walls here. The 3D studio above updates from this same apartment geometry."
              : "The client sees a clear plan preview. Detailed wall editing is reserved for factory/design review."}
          </p>
          {isFactoryMode && activeDoorWallId ? (
            <p className="designer-door-hint mt-2">
              Drag the orange marker on the selected wall, then click Split Door Here.
            </p>
          ) : null}
        </div>

        <div
          className={isFactoryMode ? "designer-canvas" : "designer-canvas designer-canvas-client"}
          aria-label="Interactive apartment layout canvas"
        >
          <div className="designer-grid" />
          {doors.map((door) => (
            <button
              aria-label={`Remove ${door.label}`}
              className="designer-door-opening"
              key={door.id}
              style={{
                height: `${door.h}%`,
                left: `${door.x}%`,
                top: `${door.y}%`,
                width: `${door.w}%`,
              }}
              title="Door opening"
              type="button"
              onClick={() => {
                if (isFactoryMode) {
                  removeDoor(door.id);
                }
              }}
            >
              <span>{door.label}</span>
            </button>
          ))}
          {walls.map((wall) => (
            <button
              aria-label={`Move ${wall.label}`}
              className={wall.locked ? "designer-wall designer-wall-locked" : "designer-wall"}
              key={wall.id}
              style={{
                height: `${wall.h}%`,
                left: `${wall.x}%`,
                top: `${wall.y}%`,
                width: `${wall.w}%`,
              }}
              type="button"
              onPointerDown={(event) => {
                if (!isFactoryMode || wall.locked) {
                  return;
                }

                const target = event.currentTarget;
                const canvas = target.parentElement;

                if (!canvas) {
                  return;
                }

                target.setPointerCapture(event.pointerId);
                const bounds = canvas.getBoundingClientRect();
                const startX = event.clientX;
                const startY = event.clientY;
                const originalX = wall.x;
                const originalY = wall.y;

                function moveWall(moveEvent: PointerEvent) {
                  const deltaX = ((moveEvent.clientX - startX) / bounds.width) * 100;
                  const deltaY = ((moveEvent.clientY - startY) / bounds.height) * 100;
                  updateWall(wall.id, {
                    x: clamp(originalX + deltaX, 1, 99 - wall.w),
                    y: clamp(originalY + deltaY, 1, 99 - wall.h),
                  });
                }

                function stopMoving() {
                  window.removeEventListener("pointermove", moveWall);
                  window.removeEventListener("pointerup", stopMoving);
                }

                window.addEventListener("pointermove", moveWall);
                window.addEventListener("pointerup", stopMoving);
              }}
            >
              <span className="designer-wall-label">
                {wall.label}
                <small>
                  {wall.locked ? "locked" : `${Math.round(wall.orientation === "horizontal" ? wall.w : wall.h)}%`}{" "}
                  {wall.orientation === "horizontal" ? "H" : "V"}
                </small>
              </span>
              {isFactoryMode && activeDoorWallId === wall.id && !wall.locked && (wall.orientation === "horizontal" ? wall.w : wall.h) >= 24 ? (
                <span
                  aria-label={`Door marker for ${wall.label}`}
                  className="designer-door-marker"
                  role="slider"
                  style={
                    wall.orientation === "horizontal"
                      ? {
                          left: `${(doorPositions[wall.id] ?? 0.5) * 100}%`,
                          top: "50%",
                        }
                      : {
                          left: "50%",
                          top: `${(doorPositions[wall.id] ?? 0.5) * 100}%`,
                        }
                  }
                  tabIndex={0}
                  title="Drag this marker, then click Split Door Here"
                  onPointerDown={(event) => {
                    const canvas = event.currentTarget.closest(".designer-canvas");

                    if (canvas instanceof HTMLElement) {
                      moveDoorMarker(event, wall, canvas);
                    }
                  }}
                />
              ) : null}
              {isFactoryMode ? (
                <span
                  aria-hidden="true"
                  className="designer-wall-resize-handle"
                  onPointerDown={(event) => {
                    const canvas = event.currentTarget.closest(".designer-canvas");

                    if (canvas instanceof HTMLElement) {
                      resizeWallFromEnd(event, wall, canvas);
                    }
                  }}
                />
              ) : null}
            </button>
          ))}
          {rooms.map((room) => (
            <button
              aria-label={`Move ${room.label}`}
              className={room.locked ? "designer-room designer-room-locked" : "designer-room"}
              key={room.id}
              style={{
                background: room.color,
                height: `${room.h}%`,
                left: `${room.x}%`,
                top: `${room.y}%`,
                width: `${room.w}%`,
              }}
              type="button"
              onPointerDown={(event) => {
                if (!isFactoryMode || room.locked) {
                  return;
                }

                const target = event.currentTarget;
                const canvas = target.parentElement;

                if (!canvas) {
                  return;
                }

                target.setPointerCapture(event.pointerId);
                const bounds = canvas.getBoundingClientRect();
                const startX = event.clientX;
                const startY = event.clientY;
                const originalX = room.x;
                const originalY = room.y;

                function moveRoom(moveEvent: PointerEvent) {
                  const deltaX = ((moveEvent.clientX - startX) / bounds.width) * 100;
                  const deltaY = ((moveEvent.clientY - startY) / bounds.height) * 100;
                  updateRoom(room.id, {
                    x: clamp(originalX + deltaX, 1, 99 - room.w),
                    y: clamp(originalY + deltaY, 1, 99 - room.h),
                  });
                }

                function stopMoving() {
                  window.removeEventListener("pointermove", moveRoom);
                  window.removeEventListener("pointerup", stopMoving);
                }

                window.addEventListener("pointermove", moveRoom);
                window.addEventListener("pointerup", stopMoving);
              }}
            >
              <strong>{room.label}</strong>
              <span>{room.locked ? "Locked core" : `${roomArea(room)} sqm`}</span>
              {isFactoryMode && !room.locked ? (
                <span
                  aria-hidden="true"
                  className="designer-room-resize-handle"
                  onPointerDown={(event) => {
                    const canvas = event.currentTarget.closest(".designer-canvas");

                    if (canvas instanceof HTMLElement) {
                      resizeRoomFromCorner(event, room, canvas);
                    }
                  }}
                />
              ) : null}
            </button>
          ))}
        </div>
      </section>

      {isFactoryMode ? (
        <div className="designer-control-columns">
          <div className="designer-room-list">
            <p className="designer-control-title">Spaces</p>
            {rooms.map((room) => (
              <div key={room.id} className="designer-room-control">
                <span>{room.label}</span>
                <button type="button" onClick={() => updateRoom(room.id, { w: clamp(room.w - 4, 12, 60) })}>
                  -
                </button>
                <button type="button" onClick={() => updateRoom(room.id, { w: clamp(room.w + 4, 12, 60) })}>
                  Wider
                </button>
                <button type="button" onClick={() => updateRoom(room.id, { h: clamp(room.h + 4, 10, 48) })}>
                  Deeper
                </button>
                {["bedroom", "bathroom", "balcony", "storage"].includes(room.type) ? (
                  <button disabled={room.locked} type="button" onClick={() => removeRoom(room.id)}>
                    Remove
                  </button>
                ) : null}
              </div>
            ))}
          </div>

          <div className="designer-wall-list">
            <p className="designer-control-title">Walls</p>
            {walls.map((wall) => (
              <div key={wall.id} className="designer-room-control">
                <span>{wall.label}</span>
                {wall.locked ? (
                  <span className="designer-locked-pill">Locked</span>
                ) : activeDoorWallId === wall.id ? (
                  <>
                    <button
                      type="button"
                      disabled={(wall.orientation === "horizontal" ? wall.w : wall.h) < 24}
                      onClick={() => splitWallForDoor(wall)}
                    >
                      Split Door Here
                    </button>
                    <button type="button" onClick={() => setActiveDoorWallId(null)}>
                      Cancel Door
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={(wall.orientation === "horizontal" ? wall.w : wall.h) < 24}
                    onClick={() => startDoorPlacement(wall)}
                  >
                    Add Door
                  </button>
                )}
                <button
                  type="button"
                  disabled={wall.locked}
                  onClick={() =>
                    updateWall(wall.id, {
                      h: wall.orientation === "vertical" ? clamp(wall.h + 6, 12, 84) : wall.h,
                      w: wall.orientation === "horizontal" ? clamp(wall.w + 6, 12, 86) : wall.w,
                    })
                  }
                >
                  Longer
                </button>
                <button
                  type="button"
                  disabled={wall.locked}
                  onClick={() =>
                    updateWall(wall.id, {
                      h: wall.orientation === "vertical" ? clamp(wall.h - 6, 12, 84) : wall.h,
                      w: wall.orientation === "horizontal" ? clamp(wall.w - 6, 12, 86) : wall.w,
                    })
                  }
                >
                  Shorter
                </button>
                <button
                  type="button"
                  disabled={wall.locked}
                  onClick={() =>
                    updateWall(wall.id, {
                      h: wall.orientation === "horizontal" ? clamp(wall.w, 12, 86) : 1.2,
                      orientation: wall.orientation === "horizontal" ? "vertical" : "horizontal",
                      w: wall.orientation === "horizontal" ? 1.2 : clamp(wall.h, 12, 84),
                    })
                  }
                >
                  Rotate
                </button>
                <button disabled={wall.locked} type="button" onClick={() => removeWall(wall.id)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="designer-interpretation">
        <div>
          <dt>Area</dt>
          <dd>{inference.desiredAreaSqm} sqm</dd>
        </div>
        <div>
          <dt>Rooms</dt>
          <dd>
            {inference.bedroomCount} bed / {inference.bathroomCount} bath
          </dd>
        </div>
        <div>
          <dt>Kitchen</dt>
          <dd>{kitchenStyleLabels[inference.kitchenStyle]}</dd>
        </div>
        <div>
          <dt>Living</dt>
          <dd>{livingPreferenceLabels[inference.livingPreference]}</dd>
        </div>
        <div>
          <dt>Balcony</dt>
          <dd>{inference.balcony ? "Yes" : "No"}</dd>
        </div>
      </div>

      <label className="designer-accessibility">
        <input name="accessibility" type="checkbox" />
        Accessible layout
      </label>

      <button className="button-primary" disabled={!connected || isPending} type="submit">
        Match This Layout To Standard Design
      </button>
      <p className="text-sm text-slate-400">
        {startModeLabels[startMode]}. The visual layout becomes structured inputs for the standard design matcher.
      </p>

      {state.message ? (
        <p className={state.ok ? "form-message form-message-success" : "form-message form-message-error"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
