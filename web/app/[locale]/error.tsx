"use client";

import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import en from "@/messages/en.json";
import pcm from "@/messages/pcm.json";

/** Error boundary. It cannot receive props, so it reads the locale from the URL and uses only the small `errors` strings. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = (usePathname().startsWith("/pcm") ? pcm : en).errors;
  return (
    <div className="mx-auto max-w-prose px-4 py-20 text-center">
      <h1 className="text-2xl">{t.title}</h1>
      <p className="mt-3 text-ink-2">{t.body}</p>
      <div className="mt-6 flex justify-center">
        <Button onClick={reset}>{t.retry}</Button>
      </div>
    </div>
  );
}
