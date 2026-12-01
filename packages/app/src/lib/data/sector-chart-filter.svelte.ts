import type { ScaleId } from "@bloknote/holy-grade";
import { getGradeFromReference } from "@bloknote/holy-grade";
import { goto } from "$app/navigation";
import { resolve } from "$app/paths";
import type { GradeBin, StatGradeType, StatStyleKey } from "@bloknote/osm-climbing";
import { searchState } from "#lib/components/shell/sidebar/search-state.svelte.js";
import { localDb } from "./db/local-db.svelte.js";

export interface SectorChartSelection {
  slug: string;
  gradeType: StatGradeType;
  scale: ScaleId;
  bin?: GradeBin;
  style?: StatStyleKey;
}

interface PreviousGradeFilters {
  min: string;
  max: string;
  gradeMin: number | undefined;
  gradeMax: number | undefined;
  discipline: StatGradeType | undefined;
  styles: string[];
  within: string | undefined;
}

class SectorChartFilter {
  selection = $state<SectorChartSelection | undefined>();
  #previous: PreviousGradeFilters | undefined;

  setScope(slug: string) {
    if (this.selection && this.selection.slug !== slug) this.clear();
  }

  async toggle(selection: SectorChartSelection, count?: number) {
    if (this.isSelected(selection)) {
      this.clear();
      return;
    }
    if (!this.#previous) {
      this.#previous = {
        min: searchState.gradeText.min,
        max: searchState.gradeText.max,
        gradeMin: searchState.filters.gradeMin,
        gradeMax: searchState.filters.gradeMax,
        discipline: searchState.filters.discipline,
        styles: [...searchState.filters.styles],
        within: searchState.filters.within,
      };
    }
    this.selection = selection;
    searchState.gradeText = {
      min: selection.bin && Number.isFinite(selection.bin.min)
        ? (getGradeFromReference(selection.bin.min + 1, selection.scale) ?? "")
        : "",
      max: selection.bin && Number.isFinite(selection.bin.max)
        ? (getGradeFromReference(selection.bin.max, selection.scale) ?? "")
        : "",
    };
    searchState.filters.gradeMin = selection.bin && Number.isFinite(selection.bin.min) ? selection.bin.min + 1 : undefined;
    searchState.filters.gradeMax = selection.bin && Number.isFinite(selection.bin.max) ? selection.bin.max : undefined;
    searchState.filters.discipline = selection.gradeType;
    searchState.filters.styles = selection.style ? [selection.style] : [];
    searchState.filters.within = selection.slug;
    if (count === 1) {
      const only = await localDb.getOnlyFilterMatch(searchState.dbFilters());
      if (only) {
        this.clear();
        await goto(resolve("/world/[...slug]", { slug: only.slug }));
      }
    }
  }

  isSelected(selection: SectorChartSelection) {
    return (
      this.selection?.slug === selection.slug &&
      this.selection.gradeType === selection.gradeType &&
      this.selection.bin?.id === selection.bin?.id &&
      this.selection.style === selection.style
    );
  }

  clear() {
    this.selection = undefined;
    if (!this.#previous) return;
    searchState.gradeText = { min: this.#previous.min, max: this.#previous.max };
    searchState.filters.gradeMin = this.#previous.gradeMin;
    searchState.filters.gradeMax = this.#previous.gradeMax;
    searchState.filters.discipline = this.#previous.discipline;
    searchState.filters.styles = this.#previous.styles;
    searchState.filters.within = this.#previous.within;
    this.#previous = undefined;
  }
}

export const sectorChartFilter = new SectorChartFilter();
