export const NO_INTERNET_MESSAGE =
  "Úgy tűnik, nincs internetkapcsolatod. Ellenőrizd, és próbáld újra!";

// A request that never reached the server has no error code, only the wording
// of whichever fetch made it: Expo's ("fetch failed: java.net.Unknown..."),
// React Native's, Chrome's, Safari's and Firefox's, in that order.
const NETWORK_FAILURE =
  /fetch failed|Network request failed|Failed to fetch|Load failed|NetworkError when attempting/i;

export const isNetworkError = (error: { message: string }) =>
  NETWORK_FAILURE.test(error.message);

/** The error's own message, or a Hungarian one when the request got no connection. */
export const describeError = (error: { message: string }) =>
  isNetworkError(error) ? NO_INTERNET_MESSAGE : error.message;
