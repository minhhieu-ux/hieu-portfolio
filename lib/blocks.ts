import {
  animeApp,
  ctvtlApp,
  memoryMapApp,
  ourMomentsApp,
  tidiApp,
  viricalApp,
  type App,
} from "@/lib/apps";
import {
  arctosSite,
  balloonSite,
  evaSite,
  infilogisSite,
  powershopSite,
  sonicLoansSite,
  spinSite,
  teslaSite,
  vietsonLogisticsSite,
  vuonuomSite,
  type Site,
} from "@/lib/sites";

// The parts of a case study that are built, not uploaded: websites to click
// through, apps to tap through, and pieces to play with. content/projects.json
// names them; the studio can move them, but only code makes a new one.
export const SITES: Record<string, Site> = {
  arctos: arctosSite,
  balloon: balloonSite,
  eva: evaSite,
  infilogis: infilogisSite,
  powershop: powershopSite,
  sonicLoans: sonicLoansSite,
  spin: spinSite,
  tesla: teslaSite,
  vietsonLogistics: vietsonLogisticsSite,
  vuonuom: vuonuomSite,
};
export const APPS: Record<string, App> = {
  anime: animeApp,
  ctvtl: ctvtlApp,
  memoryMap: memoryMapApp,
  ourMoments: ourMomentsApp,
  tidi: tidiApp,
  virical: viricalApp,
};
export const PLAYS = [
  "oree",
  "eva",
  "vietson",
  "tesla-intro",
  "tesla-footer",
] as const;
export type Play = (typeof PLAYS)[number];
