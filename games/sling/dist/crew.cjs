"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/crew.ts
var crew_exports = {};
__export(crew_exports, {
  CREW: () => CREW,
  CREW_IDS: () => CREW_IDS,
  ENEMIES: () => ENEMIES,
  crewDeck: () => crewDeck,
  isHero: () => isHero
});
module.exports = __toCommonJS(crew_exports);
var CREW_IDS = ["luffy", "zoro", "nami", "usopp", "sanji", "chopper", "robin", "franky", "brook", "jinbe"];
var CREW = {
  luffy: { name: "Luffy", power: "Gum-Gum Meteor", description: "Tubuh membesar, menghantam batu dan mendorong benteng.", color: 15754341, counter: "Batu & gravitasi" },
  zoro: { name: "Zoro", power: "Three Sword Slash", description: "Tiga tebasan menembus kayu dan memutus benang pelindung.", color: 5356678, counter: "Kayu & benang" },
  nami: { name: "Nami", power: "Thunder Tempo", description: "Petir melumpuhkan penjaga terdekat dan memadamkan medan mereka.", color: 16758869, counter: "Medan penjaga" },
  usopp: { name: "Usopp", power: "Pop Green", description: "Tiga benih menyebar, melilit penjaga dan menghantam celah sempit.", color: 10667603, counter: "Celah & penjaga" },
  sanji: { name: "Sanji", power: "Diable Jambe", description: "Tendangan api mempercepat terbang dan membakar lapis kayu.", color: 16746569, counter: "Kayu & magma" },
  chopper: { name: "Chopper", power: "Guard Point", description: "Perisai menolak debuff; Monster Point menghantam pelindung dekat.", color: 16029105, counter: "Semua debuff" },
  robin: { name: "Robin", power: "Clutch Bloom", description: "Tangan bunga mencengkeram penyangga bawah dan melemahkan perisai.", color: 13078248, counter: "Penyangga & perisai" },
  franky: { name: "Franky", power: "Radical Beam", description: "Sinar lurus melubangi logam, batu dan lapisan kaca.", color: 7524326, counter: "Batu & baja" },
  brook: { name: "Brook", power: "Soul Freeze", description: "Membekukan semua penjaga, mematikan medan dan merapuhkan kaca.", color: 12185081, counter: "Kaca & medan" },
  jinbe: { name: "Jinbe", power: "Ocean Current", description: "Gelombang air menyapu rintangan dan menetralkan magma.", color: 5422527, counter: "Magma & benteng" }
};
var ENEMIES = {
  blackbeard: { name: "Blackbeard", power: "Dark Gravity", description: "Menarik Bipy ke bawah dan mengurangi kecepatannya.", color: 7952311 },
  akainu: { name: "Akainu", power: "Magma Wall", description: "Panas magma memperlambat Bipy. Jinbe dan Sanji kebal.", color: 15755842 },
  doflamingo: { name: "Doflamingo", power: "String Cage", description: "Benang menahan hadiah. Zoro memutusnya; kalahkan penjaga untuk membuka.", color: 15562669 },
  law: { name: "Law", power: "ROOM", description: "Medan ROOM menggeser lintasan ke atas.", color: 6936529 },
  ace: { name: "Ace", power: "Flame Ring", description: "Cincin api mendorong Bipy menjauh dari hadiah.", color: 16757067 },
  shanks: { name: "Shanks", power: "Haki Guard", description: "Perisai membuat penjaga lebih tahan terhadap benturan.", color: 14054784 }
};
function isHero(value) {
  return typeof value === "string" && CREW_IDS.includes(value);
}
function crewDeck(offset) {
  return Array.from({ length: 3 }, (_, i) => CREW_IDS[(Math.max(0, Math.floor(offset)) + i) % CREW_IDS.length]);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  CREW,
  CREW_IDS,
  ENEMIES,
  crewDeck,
  isHero
});
//# sourceMappingURL=crew.cjs.map
