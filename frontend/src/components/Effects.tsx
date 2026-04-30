export const SlashEffect = () => (
  <div className="absolute z-50 pointer-events-none animate-ping">
     <div className="w-40 h-1 bg-white rotate-45 blur-sm" />
     <div className="w-40 h-1 bg-orange-500 -rotate-45 blur-md absolute inset-0" />
  </div>
);