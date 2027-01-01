import { act, fireEvent, screen } from "@testing-library/react-native";
import { TextInput } from "react-native";

// The sheet on screen: from y=100, 300 tall, so its bottom edge is at 400.
const mockScrollTo = jest.fn();
jest.mock("react-native/Libraries/Components/ScrollView/ScrollView", () => {
  const React = jest.requireActual("react");
  return {
    __esModule: true,
    default: React.forwardRef(function MockScrollView(props: object, ref: unknown) {
      React.useImperativeHandle(ref, () => ({
        scrollTo: mockScrollTo,
        measureInWindow: (cb: (...box: number[]) => void) => cb(0, 100, 300, 300),
      }));
      return React.createElement("ScrollView", props);
    }),
  };
});

import { ModalScrollView } from "@/components/ModalScrollView";
import { renderWithProviders } from "@/test-utils/renderWithProviders";

/** The sheet is scrolled to 50 and the input at `y` has just grown to `height`. */
const growInput = async (y: number, height: number) => {
  jest.spyOn(TextInput.State, "currentlyFocusedInput").mockReturnValue({
    measureInWindow: (cb: (...box: number[]) => void) => cb(0, y, 300, height),
  } as never);
  await renderWithProviders(<ModalScrollView testID="sheet" />);
  const sheet = screen.getByTestId("sheet");
  await act(async () => {
    fireEvent(sheet, "scroll", { nativeEvent: { contentOffset: { y: 50 } } });
    fireEvent(sheet, "contentSizeChange", 300, 900);
  });
};

describe("ModalScrollView", () => {
  it("scrolls a growing input's bottom back above the sheet's edge, with a gap", async () => {
    await growInput(300, 130);
    // 30 over the edge + the 12 gap, from where it was scrolled to.
    expect(mockScrollTo).toHaveBeenCalledWith({ y: 92, animated: false });
  });

  it("leaves the scroll alone while the input fits", async () => {
    await growInput(300, 60);
    expect(mockScrollTo).not.toHaveBeenCalled();
  });
});
