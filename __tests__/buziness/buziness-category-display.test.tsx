/**
 * The category on a biznisz card, and the icon its marker draws on the map.
 */
import { screen } from "@testing-library/react-native";

jest.mock("expo-router", () => require("@/test-utils/mocks/expo-router"));

import BuzinessItem from "@/components/buziness/BuzinessItem";
import BuzinessMarkerIcon from "@/components/buziness/BuzinessMarkerIcon";
import { renderWithProviders } from "@/test-utils/renderWithProviders";

describe("BuzinessItem / category", () => {
  it("shows the category's name", async () => {
    await renderWithProviders(
      <BuzinessItem
        data={{ id: 1, author: "x", title: "Kert Guru $ metszés", description: "", recommendations: 0, category: "kert" }}
      />,
    );

    expect(await screen.findByText("Kert és növények")).toBeOnTheScreen();
    expect(screen.getByTestId("buziness-item-icon", { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it("shows no icon for a biznisz from before categories", async () => {
    await renderWithProviders(
      <BuzinessItem data={{ id: 1, author: "x", title: "Régi", description: "", recommendations: 0 }} />,
    );

    expect(await screen.findByText("Régi")).toBeOnTheScreen();
    expect(screen.queryByTestId("buziness-item-icon", { includeHiddenElements: true })).toBeNull();
  });
});

describe("BuzinessMarkerIcon", () => {
  it("draws the biznisz's icon on the map", async () => {
    await renderWithProviders(<BuzinessMarkerIcon buziness={{ category: "kert", icon: "tree" }} />);

    expect(screen.getByTestId("buziness-marker-icon")).toBeOnTheScreen();
  });

  it("falls back to the plain dot without an icon or a category", async () => {
    await renderWithProviders(<BuzinessMarkerIcon buziness={{}} />);

    expect(screen.queryByTestId("buziness-marker-icon")).toBeNull();
  });
});
