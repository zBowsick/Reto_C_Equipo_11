/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Paleta Conecta — identidad visual
        crema:     "#f7f2ec",
        pergamino: "#f5e9dd",
        espresso:  "#482d28",
        terracota: "#c24b25",
        oxido:     "#a83b1c",
        arena:     "#e8ddd2",
        salvia:    "#789586",
        alerta:    "#c0392b",
        "alerta-suave": "#fdecea",
      },
      fontFamily: {
        serif: ["Georgia", "Times New Roman", "serif"],
        sans:  ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
