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

// src/arcade-engine.ts
var arcade_engine_exports = {};
__export(arcade_engine_exports, {
  Engine: () => Engine
});
module.exports = __toCommonJS(arcade_engine_exports);
var Engine = class {
  constructor(store, { visitor = true } = {}) {
    this.store = store;
    if (visitor) this.store.commit({ ...structuredClone(store.state), tickets: [], sessions: [], requests: {} });
  }
  get state() {
    return this.store.state;
  }
  commit(next) {
    this.store.commit(next);
  }
  view() {
    return { settings: { mode: "demo", paused: false }, pending: false, revision: this.state.revision, config: structuredClone(this.state.config) };
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Engine
});
//# sourceMappingURL=arcade-engine.cjs.map
