import base from "./playwright.config";
export default { ...base, testDir: "./diag", testMatch: "one.spec.ts" };
