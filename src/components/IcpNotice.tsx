"use client";

import { TriangleAlert, Users } from "lucide-react";
import { isIndividuals, placeTags } from "@/lib/icp";
import type { Icp } from "@/lib/types";

/** Warns when the map search cannot find the people the founder needs to interview. */
export function IcpNotice({ icp, tags }: { icp?: Icp; tags: string[] }) {
  const places = placeTags(tags);
  if (!isIndividuals(icp) && !places.length) return null;
  return (
    <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
      {isIndividuals(icp) && (
        <div className="flex gap-2">
          <Users className="mt-0.5 size-4 shrink-0" />
          <div>
            <b>Your customers are individual people, not businesses.</b> The map only lists businesses, so a search can&apos;t find them directly.
            Add people you can reach with <b>Add someone manually</b>.
            {!!icp?.whereToFind?.length && (
              <>
                {" "}Where to find them:
                <ul className="mt-1 list-disc pl-5">
                  {icp.whereToFind.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </>
            )}
            <p className="mt-1">
              A map search still helps: it finds <b>businesses that serve these people and can introduce you</b> (e.g. hotels, coworking spaces). They are not
              your customers, so treat what they say as second-hand.
            </p>
          </div>
        </div>
      )}
      {!!places.length && (
        <div className="flex gap-2">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <div>
            <code>{places.join(", ")}</code> {places.length > 1 ? "describe places" : "describes a place"}, not a business with someone to talk to: a search
            would list the place itself. Use business types such as <code>shop=…</code>, <code>amenity=restaurant</code>, <code>office=…</code>,{" "}
            <code>tourism=hotel</code> or <code>healthcare=…</code>.
          </div>
        </div>
      )}
    </div>
  );
}
