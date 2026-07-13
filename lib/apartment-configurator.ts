import {
  ApartmentKitchenStyle,
  ApartmentLivingPreference,
  ApartmentStartMode,
  ApartmentTemplate,
} from "@prisma/client";

export type ApartmentPreferenceInput = {
  accessibility: boolean;
  balcony: boolean;
  bathroomCount: number;
  bedroomCount: number;
  customerEmail: string | null;
  customerName: string;
  desiredAreaSqm: number;
  kitchenStyle: ApartmentKitchenStyle;
  livingPreference: ApartmentLivingPreference;
  notes: string | null;
  projectName: string;
  startMode: ApartmentStartMode;
};

export type StandardApartmentTemplate = {
  accessibility: boolean;
  balcony: boolean;
  bathroomCount: number;
  bedroomCount: number;
  code: string;
  description: string;
  kitchenStyle: ApartmentKitchenStyle;
  layoutNotes: string;
  livingPreference: ApartmentLivingPreference;
  maxAreaSqm: number;
  minAreaSqm: number;
  modules: Record<string, number>;
  name: string;
  targetAreaSqm: number;
};

export const startModeLabels: Record<ApartmentStartMode, string> = {
  BASIC_LAYOUT: "Start with basic room layout",
  CLEAN: "Start clean",
};

export const kitchenStyleLabels: Record<ApartmentKitchenStyle, string> = {
  CLOSED: "Closed kitchen",
  COMPACT: "Compact kitchenette",
  OPEN: "Open kitchen",
};

export const livingPreferenceLabels: Record<ApartmentLivingPreference, string> = {
  BALANCED: "Balanced living area",
  COMPACT: "Compact living area",
  LARGE: "Large living area",
};

export const standardApartmentTemplates: StandardApartmentTemplate[] = [
  {
    accessibility: false,
    balcony: false,
    bathroomCount: 1,
    bedroomCount: 0,
    code: "APT-A-STUDIO",
    description: "Compact studio apartment optimized for student and workforce housing.",
    kitchenStyle: "COMPACT",
    layoutNotes: "Open studio volume, compact kitchenette, one bathroom pod, minimal internal partitions.",
    livingPreference: "COMPACT",
    maxAreaSqm: 42,
    minAreaSqm: 28,
    modules: {
      "AAC-BATH-A": 1,
      "AAC-FLOOR-A-3000": 4,
      "AAC-KITCHEN-A": 1,
      "AAC-PART-A-2400": 4,
      "AAC-WALL-A-3000": 8,
    },
    name: "Studio Efficient A",
    targetAreaSqm: 34,
  },
  {
    accessibility: false,
    balcony: true,
    bathroomCount: 1,
    bedroomCount: 1,
    code: "APT-B-1BR",
    description: "One-bedroom apartment with open kitchen and balcony-ready facade package.",
    kitchenStyle: "OPEN",
    layoutNotes: "Separate bedroom, open kitchen/living zone, one bathroom pod, balcony facade allowance.",
    livingPreference: "BALANCED",
    maxAreaSqm: 62,
    minAreaSqm: 45,
    modules: {
      "AAC-BATH-A": 1,
      "AAC-FLOOR-A-3000": 6,
      "AAC-KITCHEN-A": 1,
      "AAC-PART-A-2400": 7,
      "AAC-WALL-A-3000": 12,
    },
    name: "One Bedroom Balcony B",
    targetAreaSqm: 54,
  },
  {
    accessibility: false,
    balcony: true,
    bathroomCount: 1,
    bedroomCount: 2,
    code: "APT-C-2BR",
    description: "Standard two-bedroom family apartment with larger living area.",
    kitchenStyle: "OPEN",
    layoutNotes: "Two bedrooms, open family living/kitchen, one bathroom pod, balanced circulation.",
    livingPreference: "LARGE",
    maxAreaSqm: 86,
    minAreaSqm: 68,
    modules: {
      "AAC-BATH-A": 1,
      "AAC-FLOOR-A-3000": 9,
      "AAC-KITCHEN-A": 1,
      "AAC-PART-A-2400": 11,
      "AAC-WALL-A-3000": 16,
    },
    name: "Two Bedroom Family C",
    targetAreaSqm: 76,
  },
  {
    accessibility: false,
    balcony: true,
    bathroomCount: 2,
    bedroomCount: 3,
    code: "APT-D-3BR",
    description: "Three-bedroom family unit with two bathrooms and closed kitchen option.",
    kitchenStyle: "CLOSED",
    layoutNotes: "Three bedrooms, enclosed kitchen, two bathroom pods, larger partition package.",
    livingPreference: "BALANCED",
    maxAreaSqm: 112,
    minAreaSqm: 88,
    modules: {
      "AAC-BATH-A": 2,
      "AAC-FLOOR-A-3000": 12,
      "AAC-KITCHEN-A": 1,
      "AAC-PART-A-2400": 16,
      "AAC-WALL-A-3000": 22,
      "AAC-WALL-B-3600": 4,
    },
    name: "Three Bedroom Family D",
    targetAreaSqm: 98,
  },
  {
    accessibility: true,
    balcony: false,
    bathroomCount: 1,
    bedroomCount: 1,
    code: "APT-E-ACCESS",
    description: "Accessible one-bedroom apartment with generous bathroom and circulation zones.",
    kitchenStyle: "OPEN",
    layoutNotes: "Accessible bathroom pod, wider circulation, open kitchen/living area, low partition density.",
    livingPreference: "LARGE",
    maxAreaSqm: 74,
    minAreaSqm: 58,
    modules: {
      "AAC-BATH-A": 1,
      "AAC-FLOOR-A-3000": 8,
      "AAC-KITCHEN-A": 1,
      "AAC-PART-A-2400": 7,
      "AAC-WALL-A-3000": 14,
      "AAC-WALL-B-3600": 2,
    },
    name: "Accessible One Bedroom E",
    targetAreaSqm: 66,
  },
  {
    accessibility: false,
    balcony: true,
    bathroomCount: 2,
    bedroomCount: 2,
    code: "APT-F-PREMIUM",
    description: "Premium two-bedroom apartment with larger living room and second bathroom.",
    kitchenStyle: "OPEN",
    layoutNotes: "Two bedrooms, large living area, open kitchen, two bathroom pods, upgraded facade package.",
    livingPreference: "LARGE",
    maxAreaSqm: 104,
    minAreaSqm: 82,
    modules: {
      "AAC-BATH-A": 2,
      "AAC-FLOOR-A-3000": 11,
      "AAC-KITCHEN-A": 1,
      "AAC-PART-A-2400": 13,
      "AAC-WALL-A-3000": 19,
      "AAC-WALL-B-3600": 3,
    },
    name: "Premium Two Bedroom F",
    targetAreaSqm: 92,
  },
];

export function matchApartmentTemplate<T extends ApartmentTemplate>(
  input: ApartmentPreferenceInput,
  templates: T[],
) {
  const scored = templates
    .map((template) => {
      const areaDifference = Math.abs(template.targetAreaSqm - input.desiredAreaSqm);
      const areaScore = Math.max(0, 30 - areaDifference);
      const bedroomScore = Math.max(0, 22 - Math.abs(template.bedroomCount - input.bedroomCount) * 11);
      const bathroomScore = Math.max(0, 14 - Math.abs(template.bathroomCount - input.bathroomCount) * 7);
      const kitchenScore = template.kitchenStyle === input.kitchenStyle ? 12 : 3;
      const livingScore = template.livingPreference === input.livingPreference ? 10 : 3;
      const balconyScore = template.balcony === input.balcony ? 6 : 0;
      const accessibilityScore = template.accessibility === input.accessibility ? 6 : input.accessibility ? -12 : 0;
      const withinRangeBonus =
        input.desiredAreaSqm >= template.minAreaSqm && input.desiredAreaSqm <= template.maxAreaSqm ? 8 : 0;
      const score = Math.max(
        0,
        Math.min(
          100,
          Math.round(
            areaScore +
              bedroomScore +
              bathroomScore +
              kitchenScore +
              livingScore +
              balconyScore +
              accessibilityScore +
              withinRangeBonus,
          ),
        ),
      );

      return { score, template };
    })
    .sort((a, b) => b.score - a.score || Math.abs(a.template.targetAreaSqm - input.desiredAreaSqm) - Math.abs(b.template.targetAreaSqm - input.desiredAreaSqm));

  return scored[0];
}
