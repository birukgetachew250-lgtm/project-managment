/** @type {import('@ducanh2912/next-pwa').PWAConfig} */
const pwaOptions = {
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  // add your own strategies to the existing ones
  // Your custom strategies can be added here
  // fallbacks: {
  //   image: "/static/images/fallback.png",
  //   // document: "/fallback", // if you want to fallback to a custom page
  // },
};

module.exports = pwaOptions;
