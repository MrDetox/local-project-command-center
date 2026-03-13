/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                background: '#0a0a0a',
                surface: '#171717',
                primary: '#3b82f6',
                secondary: '#8b5cf6',
                success: '#22c55e',
                danger: '#ef4444',
                warning: '#f59e0b',
                textMain: '#f3f4f6',
                textMuted: '#9ca3af',
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            }
        },
    },
    plugins: [],
}
