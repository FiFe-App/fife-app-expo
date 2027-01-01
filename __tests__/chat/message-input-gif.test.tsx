import { fireEvent, screen } from "@testing-library/react-native";

import { MessageInput } from "@/components/chat/MessageInput";
import { renderWithProviders } from "@/test-utils/renderWithProviders";

const renderInput = (props: Partial<Parameters<typeof MessageInput>[0]> = {}) =>
  renderWithProviders(
    <MessageInput
      value=""
      onChangeText={jest.fn()}
      onSend={jest.fn()}
      images={[]}
      onImagesChange={jest.fn()}
      {...props}
    />,
  );

describe("MessageInput GIF button", () => {
  const key = process.env.EXPO_PUBLIC_GIPHY_API_KEY;
  afterEach(() => {
    process.env.EXPO_PUBLIC_GIPHY_API_KEY = key;
  });

  it("shows even without a GIPHY key, and the picker says why it is empty", async () => {
    delete process.env.EXPO_PUBLIC_GIPHY_API_KEY;
    await renderInput({ onSendGif: jest.fn() });

    await fireEvent.press(screen.getByLabelText("GIF küldése"));

    expect(await screen.findByText(/GIF-keresés még nincs beállítva/)).toBeTruthy();
  });

  it("is not offered where GIFs cannot be sent", async () => {
    await renderInput();
    expect(screen.queryByLabelText("GIF küldése")).toBeNull();
  });

  it("gives way to the send button while there is text", async () => {
    await renderInput({ onSendGif: jest.fn(), value: "Szia" });
    expect(screen.queryByLabelText("GIF küldése")).toBeNull();
    expect(screen.getByLabelText("Küldés")).toBeTruthy();
  });
});
