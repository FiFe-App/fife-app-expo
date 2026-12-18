// Jest tests import a few pieces of Supabase edge-function code (they run on
// Deno), e.g. __tests__/functions/unsubscribe.test.ts. The app's tsconfig
// excludes supabase/functions, but a file a test imports is still checked, so
// it needs the one Deno global those modules read. The test stubs it at runtime.
declare const Deno: {
  env: { get(name: string): string | undefined };
};
