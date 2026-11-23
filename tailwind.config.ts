import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        aqi: {
          good: "#009966",         // 0 - 50 (CPCB Good)
          satisfactory: "#58A637", // 51 - 100 (CPCB Satisfactory)
          moderate: "#FFDE33",     // 101 - 200 (CPCB Moderate)
          poor: "#FF9933",         // 201 - 300 (CPCB Poor)
          veryPoor: "#CC0033",     // 301 - 400 (CPCB Very Poor)
          severe: "#7E0023",       // 401 - 500 (CPCB Severe)
        },
      },
    },
  },
  plugins: [],
};

export default config;
