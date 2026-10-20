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

// src/moments.ts
var moments_exports = {};
__export(moments_exports, {
  MOMENT_POSE_IDS: () => MOMENT_POSE_IDS,
  momentPoseIndex: () => momentPoseIndex
});
module.exports = __toCommonJS(moments_exports);
var MOMENT_POSE_IDS = ["cinderella", "twirl", "whisper", "offering", "vow", "hug", "pat"];
function momentPoseIndex(id, alternative = false) {
  if (alternative) return 7;
  const index = MOMENT_POSE_IDS.findIndex((pose) => pose === id);
  return index < 0 ? 7 : index;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  MOMENT_POSE_IDS,
  momentPoseIndex
});
//# sourceMappingURL=moments.cjs.map
