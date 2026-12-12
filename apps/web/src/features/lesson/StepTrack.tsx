import "./lesson.css";

type Props = {
  label: string;
  completed: number;
  total: number;
  current?: number;
  percent?: number;
};

export function StepTrack({ label, completed, total, current = completed, percent }: Props) {
  return (
    <div
      className="arena-track"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={percent === undefined ? total || 1 : 100}
      aria-valuenow={percent ?? completed}
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={index < completed ? "step-complete" : index === current ? "step-current" : ""}
        />
      ))}
    </div>
  );
}
