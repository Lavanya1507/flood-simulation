/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                flood: {
                    none: '#FFFFFF',
                    low: '#3B82F6',
                    moderate: '#1E3A8A',
                    high: '#F97316',
                    critical: '#EF4444',
                }
            }
        },
    },
    plugins: [],
}
