export default {
  devIndicators: false,
  ...(process.env.PIXELATE_STATIC === "1" ? { output: "export" } : {}),
};
