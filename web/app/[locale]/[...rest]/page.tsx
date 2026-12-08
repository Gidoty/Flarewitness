import { notFound } from "next/navigation";

// Any URL we do not serve renders the localized not-found page.
export default function CatchAll() {
  notFound();
}
