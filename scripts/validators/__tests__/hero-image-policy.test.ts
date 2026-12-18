import { describe, expect, it } from "vitest";
import {
  heroImageFileNameProblem,
  heroImageFileNameProblemForName,
} from "../hero-image-policy";

const commons = (file: string) =>
  `https://upload.wikimedia.org/wikipedia/commons/a/ab/${file}`;
const thumb = (file: string) =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/${file}/1280px-${file}`;

describe("hero image file name policy (KAI-553)", () => {
  it.each([
    ["Kobe_montage1.jpg", "Wikipedia montage"],
    ["Hakodate Montage.jpg", "montage with a capital letter"],
    ["Fuji-Hakone-Izu_National_Park_banner.jpg", "banner"],
    ["Oki_Islands_Relief_Map,_SRTM.jpg", "relief map"],
    ["Map_Kumano_Kodo.png", "route map"],
    ["Okonomi-mura_logo.png", "logo"],
    ["Traditional_style_toilet_at_Hamarikyu_Gardens.jpg", "toilet"],
    ["Flag_of_Japan,_sightseeing_boat.jpg", "flag close-up"],
  ])("rejects %s (%s)", (file) => {
    expect(heroImageFileNameProblem(commons(file))?.severity).toBe("error");
    expect(heroImageFileNameProblem(thumb(file))?.severity).toBe("error");
  });

  it.each([
    "Hakone_Town_Hall.JPG",
    "Ureshino_city_office.JPG",
    "Himi_city_hall.jpg",
  ])("warns, not rejects, a town hall file: %s", (file) => {
    expect(heroImageFileNameProblem(commons(file))?.severity).toBe("warning");
  });

  it.each([
    "Himeji_castle_in_may_2015.jpg",
    "View_of_Mount_Fuji_from_Lake_Ashi.jpg",
    "Mapo_Bridge_at_night.jpg",
    "Flagstaff_Tower.jpg",
    "Banneret_Hall_garden.jpg",
  ])("accepts a normal place photo: %s", (file) => {
    expect(heroImageFileNameProblem(commons(file))).toBeNull();
  });

  it("ignores URLs without a Wikimedia file name, such as Unsplash", () => {
    expect(
      heroImageFileNameProblem("https://images.unsplash.com/photo-1?w=1080"),
    ).toBeNull();
  });

  it("accepts a Commons title with the File: prefix", () => {
    expect(
      heroImageFileNameProblemForName("File:Kobe montage1.jpg")?.severity,
    ).toBe("error");
  });
});
