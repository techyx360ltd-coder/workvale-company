import {
  citiesForNigeriaState,
  nigeriaStateOptions,
} from "@/lib/nigeria-locations";

export { citiesForNigeriaState, nigeriaStateOptions };

export const locationScopeOptions = ["Internal", "Client"] as const;

export { countryOptions as locationCountryOptions } from "@/lib/countries";

export const addLocationSteps = [
  {
    id: 1,
    title: "Location details",
    description: "Name, code, and scope",
  },
  {
    id: 2,
    title: "Address",
    description: "Where this site is",
  },
  {
    id: 3,
    title: "Review",
    description: "Confirm and create",
  },
] as const;

export type AddLocationFormState = {
  name: string;
  code: string;
  scope: (typeof locationScopeOptions)[number];
  clientId: string;
  clientName: string;
  country: string;
  state: string;
  city: string;
  address: string;
};

export const initialAddLocationForm: AddLocationFormState = {
  name: "",
  code: "",
  scope: "Internal",
  clientId: "",
  clientName: "",
  country: "Nigeria",
  state: "",
  city: "",
  address: "",
};
