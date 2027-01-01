import { Tables } from "@/database.types";
import { Href } from "expo-router";

// People type their handles and sites in many shapes: "site.hu",
// "https://site.hu", "@handle", "instagram.com/handle". Strip what we add
// ourselves so the link never ends up as "https://https://…".
const withoutScheme = (value: string) =>
  value.trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");

const handle = (value: string, host: RegExp) =>
  withoutScheme(value)
    .replace(host, "")
    .replace(/^@/, "")
    .replace(/^\/+/, "");

const getLinkForContact = (
  contact: Tables<"contacts">,
  edit?: boolean,
): Href => {
  const data = contact.data ?? "";
  if (contact.type === "EMAIL") return `mailto:${data.trim()}`;
  if (contact.type === "TEL") return `tel:${data.replace(/[^\d+]/g, "")}`;
  if (contact.type === "INSTAGRAM")
    return `https://instagram.com/${encodeURI(handle(data, /^(www\.)?instagram\.com\/?/i))}`;
  if (contact.type === "FACEBOOK")
    return `https://facebook.com/${encodeURI(handle(data, /^(www\.|m\.)?facebook\.com\/?/i))}`;
  if (contact.type === "WEB") return `https://${withoutScheme(data)}`;
  if (contact.type === "MESSAGE" || contact.type === "I-HELP-YOU")
    return { pathname: "/chat/[uid]", params: { uid: contact.author } };
  return "" as Href;
};

export default getLinkForContact;
