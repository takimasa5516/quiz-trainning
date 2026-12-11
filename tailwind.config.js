/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        minhaya: {
          blue: '#1e3a8a',
          navy: '#0f172a',
          gold: '#f59e0b',
          red: '#ef4444',
          green: '#10b981',
          accent: '#3b82f6',
          panel: '#1e293b'
        }
      },
      animation: {
        'pulse-fast': 'pulse 0.8s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}
