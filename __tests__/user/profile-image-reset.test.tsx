import { render } from "@testing-library/react-native";
import React from "react";

import ProfileImage from "@/components/ProfileImage";

jest.mock("@/lib/supabase/supabase", () => ({
  supabase: {
    storage: {
      from: () => ({ getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn.test/${path}` } }) }),
    },
  },
}));

describe("ProfileImage", () => {
  it("drops the previous picture when the next profile has none", async () => {
    const view = await render(<ProfileImage uid="a" avatar_url="https://img.test/a.jpg" />);
    expect(JSON.stringify(view.toJSON())).toContain("https://img.test/a.jpg");

    await view.rerender(<ProfileImage uid="b" avatar_url={null} />);
    expect(JSON.stringify(view.toJSON())).not.toContain("https://img.test/a.jpg");
  });
});
