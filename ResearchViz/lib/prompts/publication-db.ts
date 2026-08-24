export interface PublicationStandard {
  name: string;
  widthSingleInches: number;
  widthDoubleInches: number;
  fontFamily: string;
  baseFontSize: number;
  dpi: number;
  notes: string;
}

export const PUBLICATION_DATABASE: Record<string, PublicationStandard> = {
  "Nature / Nature family journals": {
    name: "Nature Family",
    widthSingleInches: 3.5, // 89mm
    widthDoubleInches: 7.2, // 183mm
    fontFamily: "sans-serif", // Arial or Helvetica preferred
    baseFontSize: 8,
    dpi: 300,
    notes: "Arial or Helvetica. Single col 89mm, double col 183mm. Max height 247mm."
  },
  "IEEE journals/conferences": {
    name: "IEEE",
    widthSingleInches: 3.5,
    widthDoubleInches: 7.16,
    fontFamily: "serif", // Times New Roman preferred
    baseFontSize: 9,
    dpi: 300,
    notes: "Times New Roman preferred. Single column 3.5in, double column 7.16in."
  },
  "ACM journals/conferences": {
    name: "ACM",
    widthSingleInches: 3.33,
    widthDoubleInches: 7.0,
    fontFamily: "sans-serif", // Libertine / Arial / Helvetica
    baseFontSize: 9,
    dpi: 300,
    notes: "Libertine or Helvetica. Single column 3.33in, double column 7in."
  },
  "Elsevier journals": {
    name: "Elsevier",
    widthSingleInches: 3.54, // 90mm
    widthDoubleInches: 7.48, // 190mm
    fontFamily: "sans-serif", // Arial / Times preferred
    baseFontSize: 9,
    dpi: 300,
    notes: "Arial or Times preferred. Single col 90mm, double col 190mm."
  },
  "Springer journals": {
    name: "Springer",
    widthSingleInches: 3.3, // 84mm
    widthDoubleInches: 6.9, // 174mm
    fontFamily: "sans-serif", // Arial / Helvetica preferred
    baseFontSize: 8,
    dpi: 300,
    notes: "Arial or Helvetica preferred. Single col 84mm, double col 174mm."
  },
  "NeurIPS / ICML / ICLR": {
    name: "NeurIPS/ICML/ICLR",
    widthSingleInches: 5.5, // NeurIPS text block is 5.5 inches wide, usually single column layout
    widthDoubleInches: 5.5,
    fontFamily: "serif", // Computer Modern
    baseFontSize: 10,
    dpi: 300,
    notes: "LaTeX Computer Modern style. Single-column spanning."
  },
  "CVPR / ICCV / ECCV": {
    name: "CVPR/ICCV/ECCV",
    widthSingleInches: 3.25,
    widthDoubleInches: 6.875,
    fontFamily: "serif", // Times preferred
    baseFontSize: 9,
    dpi: 300,
    notes: "Times New Roman preferred. Single column 3.25in, double column 6.875in."
  },
  "arXiv preprint only": {
    name: "arXiv Preprint",
    widthSingleInches: 6.0,
    widthDoubleInches: 6.0,
    fontFamily: "sans-serif",
    baseFontSize: 10,
    dpi: 150,
    notes: "Flexible standard. Clean minimal design with high readability."
  },
  "Thesis/Dissertation": {
    name: "Thesis / Dissertation",
    widthSingleInches: 6.0,
    widthDoubleInches: 6.0,
    fontFamily: "serif",
    baseFontSize: 11,
    dpi: 300,
    notes: "Usually times/serif, standard 6 inch margins page width."
  },
  "Other (specify below)": {
    name: "Custom Standard",
    widthSingleInches: 4.5,
    widthDoubleInches: 7.0,
    fontFamily: "sans-serif",
    baseFontSize: 10,
    dpi: 300,
    notes: "User-defined fallback options."
  }
};

export function getSpecsForVenue(venue: string, isDoubleCol: boolean): { width: number; height: number; fontFamily: string; baseFontSize: number; dpi: number } {
  const standard = PUBLICATION_DATABASE[venue] || PUBLICATION_DATABASE["arXiv preprint only"];
  const width = isDoubleCol ? standard.widthDoubleInches : standard.widthSingleInches;
  // Golden ratio default for height
  const height = width / 1.618;
  
  let font = 'sans-serif';
  if (standard.fontFamily === 'serif') {
    font = 'DejaVu Serif'; // Available standard font in matplotlib
  } else if (standard.fontFamily === 'sans-serif') {
    font = 'DejaVu Sans'; // Matplotlib standard sans font
  }

  return {
    width,
    height,
    fontFamily: font,
    baseFontSize: standard.baseFontSize,
    dpi: standard.dpi
  };
}
