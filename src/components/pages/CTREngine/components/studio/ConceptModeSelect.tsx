import React from "react";
import type { StudioBriefInputV1 } from "../../../../../types/thumbnailStudio";
import { StudioSelect } from "./StudioSelect";

type Mode = NonNullable<StudioBriefInputV1["conceptMode"]>;

export function ConceptModeSelect({ value, onChange, disabled }: {
  value?: Mode;
  onChange: (mode: Mode) => void;
  disabled?: boolean;
}) {
  return (
    <div className="studio-concept-mode w-64 max-w-full">
      <StudioSelect aria-label="Concept direction" value={value ?? "explore"} disabled={disabled}
        onChange={event => onChange(event.target.value === "variations" ? "variations" : "explore")}>
        <option value="explore">Explore different ideas</option>
        <option value="variations">Variations of the same idea</option>
      </StudioSelect>
    </div>
  );
}
