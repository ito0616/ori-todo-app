import type { Todo } from "./types";
import dayjs from "dayjs";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter";
import { twMerge } from "tailwind-merge";

dayjs.extend(isSameOrAfter);

type Props = {
  todos: Todo[];
};

const DAYS_JP = ["日", "月", "火", "水", "木", "金", "土"];

const submitLabels: Record<string, { text: string; className: string }> = {
  paper: { text: "紙", className: "bg-taupe-500 text-slate-100" },
  teams: { text: "Teams", className: "bg-blue-500/80 text-white" },
  classroom: { text: "Classroom", className: "bg-emerald-500/80 text-white" },
};

const countToColor = (count: number): string => {
  if (count === 0) return "";
  if (count === 1) return "bg-blue-200 text-blue-800";
  if (count === 2) return "bg-violet-200 text-violet-800";
  return "bg-pink-200 text-pink-800";
};

const Calendar = ({ todos }: Props) => {
  const today = dayjs().startOf("day");

  const days = Array.from({ length: 21 }, (_, i) => today.add(i, "day"));

  const countByDate: Record<string, Todo[]> = {};
  for (const todo of todos) {
    if (!todo.isDone && todo.deadline !== null) {
      const key = dayjs(todo.deadline).format("YYYY-MM-DD");
      if (!countByDate[key]) countByDate[key] = [];
      countByDate[key].push(todo);
    }
  }
  for (const key of Object.keys(countByDate)) {
    countByDate[key].sort(
      (a, b) => (a.deadline as Date).getTime() - (b.deadline as Date).getTime(),
    );
  }

  const startOffset = days[0].day(); 

  return (
    <div className="mb-4 rounded-xl bg-white p-4 drop-shadow-sm">
      <h2 className="mb-3 text-sm font-bold text-slate-700">カレンダー</h2>

      <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm bg-blue-300" />
          1個
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm bg-violet-300" />
          2個
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm bg-pink-400" />
          3個以上
        </span>
      </div>

      <div className="mb-1 grid grid-cols-7 text-center text-xs font-semibold text-slate-500">
        {DAYS_JP.map((d) => (
          <div key={d} className={d === "日" ? "text-red-400" : d === "土" ? "text-blue-400" : ""}>
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: startOffset }, (_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {days.map((day) => {
          const key = day.format("YYYY-MM-DD");
          const tasksOnDay = countByDate[key] ?? [];
          const count = tasksOnDay.length;
          const isToday = day.isSame(today, "day");
          const isSun = day.day() === 0;
          const isSat = day.day() === 6;

          const tooltipPosition =
            day.day() <= 1
              ? "left-0"
              : day.day() >= 5
                ? "right-0"
                : "left-1/2 -translate-x-1/2";

          return (
            <div
              key={key}
              tabIndex={count > 0 ? 0 : undefined}
              className={twMerge(
                "group relative flex flex-col items-center rounded-md py-1.5 text-xs transition-transform",
                count > 0 && "cursor-pointer hover:scale-105 focus:outline-none",
                countToColor(count),
                count === 0 && "text-slate-700",
                isToday && "",
                !countToColor(count) && isSun && "text-red-400",
                !countToColor(count) && isSat && "text-blue-400",
              )}
            >
              <span className="font-medium leading-tight">{day.date()}</span>
              {count > 0 && (
                <span className="mt-0.5 text-[10px] font-bold leading-none opacity-80">
                  {count}件
                </span>
              )}

              {count > 0 && (
                <div
                  role="tooltip"
                  className={twMerge(
                    "pointer-events-none absolute bottom-full z-20 mb-2 hidden w-60 rounded-lg border border-zinc-400 bg-zinc-600 p-2.5 text-left text-white shadow-xl group-hover:block group-focus:block",
                    tooltipPosition,
                  )}
                >
                  <div className="mb-1.5 flex items-center justify-between border-b border-slate-500 pb-1 text-[11px] font-semibold text-slate-300">
                    <span>
                      {day.format("M/D")} ({DAYS_JP[day.day()]})
                    </span>
                    <span>{count}件</span>
                  </div>
                  <ul className="space-y-1.5">
                    {tasksOnDay.map((task) => (
                      <li
                        key={task.id}
                        className="flex flex-col gap-0.5 rounded bg-gray-500 px-2 py-1"
                      >
                        <span className="text-xs font-medium leading-snug break-words text-white">
                          {task.name}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-white">
                          {task.deadline && (
                            <span>{dayjs(task.deadline).format("HH:mm")}</span>
                          )}
                          {task.submit && submitLabels[task.submit] && (
                            <span
                              className={twMerge(
                                "rounded px-1.5 py-0.5 font-medium leading-none",
                                submitLabels[task.submit].className,
                              )}
                            >
                              {submitLabels[task.submit].text}
                            </span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Calendar;
