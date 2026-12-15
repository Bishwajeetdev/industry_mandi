// Standard RGB channels support Tailwind opacity modifiers without relative-color syntax.
const tone = key => "rgb(var(--rgb-" + key + ") / <alpha-value>)";
const family = {
  50:tone("bg"),100:tone("line"),200:tone("line"),300:tone("slate-400"),
  400:tone("orange"),500:tone("orange-deep"),600:tone("orange-deep"),
  700:tone("slate-600"),800:tone("charcoal-2"),900:tone("charcoal"),950:tone("ink")
};
const semantic = Object.fromEntries("red rose sky amber yellow blue cyan purple green emerald violet indigo teal pink orange lime".split(" ").map(k=>[k,family]));
/** @type {import('tailwindcss').Config} */
export default {
  content: { relative: true, files: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ] },
  theme: {
    extend: {
      fontFamily: {display:["var(--display)"],sans:["var(--copy)"],mono:["var(--mono)"]},
      colors: {
        ...semantic,
        slate:{...family,400:tone("slate-400"),500:tone("slate-500"),600:tone("slate-600"),700:tone("line-dark")},
        north: Object.fromEntries("bg surface ink charcoal charcoal-2 slate-600 slate-500 slate-400 line line-dark orange orange-deep orange-glow scan-blue".split(" ").map(key=>[key,key==="orange-glow"?"var(--orange-glow)":tone(key)])),
        brand:{DEFAULT:tone("orange"),hover:tone("orange-deep"),glow:"var(--orange-glow)",subtle:"var(--brand-orange-subtle)",dark:tone("ink")},
        primary:{DEFAULT:tone("orange-deep"),dark:tone("charcoal"),light:tone("orange")},
        navy:family,
        "slate-850":tone("charcoal-2"),
        surface:{DEFAULT:tone("surface"),dim:tone("bg"),bright:tone("surface"),card:tone("surface")},
        mint:{DEFAULT:tone("slate-600"),dim:tone("slate-500"),bg:tone("bg")},
        amber:{...family,DEFAULT:tone("orange"),bg:tone("bg")},
        precision:{cyan:tone("slate-600"),glow:"var(--orange-glow)"}
      },
      borderRadius: {xl:"0","2xl":"0","3xl":"0"},
      boxShadow: {subtle:"none",premium:"none","glow-orange":"none","glow-cyan":"none"},
      animation: {
        'fade-in': 'fadeIn 0.25s ease-in-out',
        'slide-up': 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-subtle': 'pulseSubtle 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
  corePlugins: {
    preflight: false,
  },
  plugins: [],
}
