/**
 * @type {import('electron-builder').Configuration}
 * @see https://www.electron.build/configuration/configuration
 */
module.exports = {
  appId: "com.researchviz.app",
  productName: "Snooze",
  copyright: "Copyright © 2026",
  directories: {
    output: "dist"
  },
  files: [
    "dist-electron/**/*",
    "out/**/*",
    "public/**/*",
    "package.json"
  ],
  win: {
    target: "nsis",
    icon: "public/icon.ico",
    artifactName: "${productName}_Setup_${version}.${ext}"
  },
  mac: {
    target: "dmg",
    icon: "public/icon.png",
    category: "public.app-category.productivity"
  },
  linux: {
    target: "AppImage",
    icon: "public/icon.png",
    category: "Office"
  }
};
