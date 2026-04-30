interface SpriteProps {
  col: number;
  row: number;
  sheet?: 'monsters' | 'rogues';
  className?: string;
}

export const Sprite = ({ col, row, sheet = 'monsters', className = '' }: SpriteProps) => {
  const size = 32;

  return (
    <div
      aria-hidden="true"
      className={`pixel-sprite ${className}`}
      style={{
        backgroundImage: `url('/assets/32rogues/${sheet}.png')`,
        backgroundPosition: `-${col * size}px -${row * size}px`
      }}
    />
  );
};