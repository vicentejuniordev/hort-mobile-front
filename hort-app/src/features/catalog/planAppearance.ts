// Keep each plan's visual identity when sorting, paginating or opening details.
const palettes = [
  {
    background: '#EDF6EC',
    border: '#C6DDC4',
    accent: '#245B2B',
    badge: '#D7EBD3',
  },
  {
    background: '#FFF5E5',
    border: '#E8D4B1',
    accent: '#79501D',
    badge: '#F3E3C4',
  },
  {
    background: '#F3EFFA',
    border: '#D8CCE9',
    accent: '#604180',
    badge: '#E6DCF3',
  },
] as const;

export const planPalette = (id: number) => palettes[(id - 1) % palettes.length];

export const planFrequency = (frequency: number) =>
  frequency === 7 ? 'Todos os dias' : `${frequency}x por semana`;
