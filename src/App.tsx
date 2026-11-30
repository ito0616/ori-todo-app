import { useState, useEffect} from "react";
import type { ChangeEvent } from "react";
import type { Todo} from "./types";
import { initTodos } from "./initTodos";
import WelcomeMessage from "./WelcomeMessage";
import TodoList from "./TodoList";
import Calendar from "./Calendar";
import { v4 as uuid } from "uuid";
import { twMerge } from "tailwind-merge";
import dayjs from "dayjs";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTriangleExclamation, faClock,} from "@fortawesome/free-solid-svg-icons";

const localStorageKey = "TodoApp";
const trashKey = "TodoApp_trash";

const submitOrder: Record<string, number> = {
  paper: 0,
  teams: 1,
  classroom: 2,
};

const submitLabels: Record<string, { text: string; className: string }> = {
  paper: { text: "紙", className: "bg-slate-100 text-slate-600" },
  teams: { text: "Teams", className: "bg-purple-100 text-purple-700" },
  classroom: { text: "Classroom", className: "bg-green-100 text-green-700" },
};

type StoredTodo = {
  id: string;
  name: string;
  isDone: boolean;
  deadline: string | null;
  createdAt: string;
  submit: "paper" | "teams" | "classroom" | null;
};

const loadTodos = (): Todo[] => {
  const todoJsonStr = localStorage.getItem(localStorageKey);
  if (todoJsonStr === null) {
    return initTodos;
  }
  const storedTodos: StoredTodo[] = JSON.parse(todoJsonStr);
  return storedTodos.map((todo) => ({
    ...todo,
    deadline: todo.deadline === null ? null : new Date(todo.deadline),
    createdAt: new Date(todo.createdAt),
  }));
};

const loadTrashed = (): Todo[] => {
  const json = localStorage.getItem(trashKey);
  if (!json) return [];
  const stored: StoredTodo[] = JSON.parse(json);
  return stored.map((todo) => ({
    ...todo,
    deadline: todo.deadline === null ? null : new Date(todo.deadline),
    createdAt: new Date(todo.createdAt),
  }));
};

const getTodoNameError = (name: string): string => {
  const trimmedName = name.trim();
  if(trimmedName.length < 2 || trimmedName.length > 32){
    return "前後の空白を除いて、2文字以上32文字以内で入力してください"
  };
  return "";
}

type SortKey = "createdAt" | "deadline" | "submit" | null;

const App = () => {
  const [todos, setTodos] = useState<Todo[]>(loadTodos);
  const [trashedTodos, setTrashedTodos] = useState<Todo[]>(loadTrashed);
  const [showTrash, setShowTrash] = useState(false);
  const [activeSort, setActiveSort] = useState<SortKey>(null);
  const [newTodoName, setNewTodoName] = useState("");
  const [newTodoDeadline, setNewTodoDeadline] = useState<Date | null>(null);
  const [newTodoSubmit, setNewTodoSubmit] = useState<"paper" | "teams" | "classroom" | null>(null);
  const [isNameTouched, setIsNameTouched] = useState(false);
  
  const uncompletedCount = todos.filter((todo) => !todo.isDone).length;
  const completedCount = todos.length - uncompletedCount;

  const nearTodos = [...todos]
    .filter((todo) => !todo.isDone && todo.deadline !== null)
    .sort((a, b) => (a.deadline as Date).getTime() - (b.deadline as Date).getTime())
    .slice(0, 3);

  const newTodoNameError = getTodoNameError(newTodoName);
  const isNewTodoNameInvalid = newTodoNameError !== "";
  const showNewTodoNameError = isNameTouched && isNewTodoNameInvalid;

  const updateNewTodoName = (e: ChangeEvent<HTMLInputElement>) => {
    setNewTodoName(e.target.value);
    setIsNameTouched(true);
  };

  useEffect(() => {
    localStorage.setItem(localStorageKey, JSON.stringify(todos));
  }, [todos]);

  useEffect(() => {
    localStorage.setItem(trashKey, JSON.stringify(trashedTodos));
  }, [trashedTodos]);

  const updateDeadline = (e: ChangeEvent<HTMLInputElement>) => {
    const dt = e.target.value;
    setNewTodoDeadline(dt === "" ? null : new Date(dt));
  };

  const setDeadlineTime = (hours: number, minutes: number) => {
  const base = newTodoDeadline ? new Date(newTodoDeadline) : new Date();
  base.setHours(hours, minutes, 0, 0);
  setNewTodoDeadline(base);
  };

  const addNewTodo = () => {
    if(isNewTodoNameInvalid){
      setIsNameTouched(true);
      return;
    };

    const newTodo: Todo = {
      id: uuid(),
      name: newTodoName.trim(),
      isDone: false,
      deadline: newTodoDeadline,
      createdAt: new Date(),
      submit: newTodoSubmit,
    };

    setTodos((currentTodos) => [...currentTodos, newTodo]);
    setActiveSort(null);
    setNewTodoName("");
    setNewTodoDeadline(null);
    setNewTodoSubmit(null);
    setIsNameTouched(false);
  };

  const updateIsDone = (id: string, value: boolean) => {
    setTodos((currentTodos) =>
      currentTodos.map((todo) => {
        if (todo.id === id) {
          return { ...todo, isDone: value };
        } else {
          return todo;
        }
      }),
    );
  };

  const removeCompletedTodos = () => {
    const completed = todos.filter((todo) => todo.isDone);
    if (completed.length > 0) {
      setTrashedTodos((prev) => [...completed, ...prev]);
    }
    setTodos((currentTodos) => currentTodos.filter((todo) => !todo.isDone));
  };

  const remove = (id: string) => {
    const target = todos.find((t) => t.id === id);
    if (target) setTrashedTodos((prev) => [target, ...prev]);
    setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== id));
  };

  const removeTrashedTodo = (id: string) => {
    setTrashedTodos((prev) => prev.filter((todo) => todo.id !== id));
  };

  const sortDeadline = () => {
    setActiveSort("deadline");
    setTodos((todo) =>
      [...todo].sort((a, b) => {
        if (a.deadline === null && b.deadline === null) return 0;
        if (a.deadline === null) return 1;
        if (b.deadline === null) return -1;
        return a.deadline.getTime() - b.deadline.getTime();
      })
    );
  };

  const sortCreatedAt = () => {
    setActiveSort("createdAt");
    setTodos((todo) =>
      [...todo].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    );
  };

  const sortSubmit = () => {
    setActiveSort("submit");
    setTodos((todo) =>
      [...todo].sort((a, b) => {
        const aOrder = a.submit !== null ? (submitOrder[a.submit] ?? 99) : 99;
        const bOrder = b.submit !== null ? (submitOrder[b.submit] ?? 99) : 99;
        return aOrder - bOrder;
      })
    );
  };

  return (
    <div className="mx-4 my-10 max-w-4xl md:mx-auto">
      <h1 className="mb-2 text-3xl font-bold">一目で<strong>「課題あるやん」</strong>TODOアプリ</h1>
      <div className="mb-5">
        <WelcomeMessage
          uncompletedCount={uncompletedCount}
        />
      </div>

      <div className="mx-auto w-full max-w-2xl">
        <Calendar todos={todos} />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-5 md:grid-cols-2 md:items-start">
        <div className="min-w-0 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-700">
            期限が近いTODO
          </h2>
          {nearTodos.length === 0 ? (
            <p className="text-xs text-amber-700/80">
              期限が設定された未完了のタスクはありません。
            </p>
          ) : (
            <ol className="space-y-2">
              {nearTodos.map((todo) => (
                <li
                  key={todo.id}
                  className="flex flex-col gap-1 rounded-lg bg-white px-3 py-2 shadow-sm"
                >
                  <span className="truncate text-sm font-medium text-slate-700">
                    {todo.name}
                  </span>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <FontAwesomeIcon icon={faClock} />
                      {dayjs(todo.deadline).format("YYYY/MM/DD HH:mm")}
                    </span>
                    {todo.submit && submitLabels[todo.submit] && (
                      <span
                        className={twMerge(
                          "rounded-full px-2 py-0.5 text-[11px] font-medium",
                          submitLabels[todo.submit].className,
                        )}
                      >
                        {submitLabels[todo.submit].text}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addNewTodo();
          }}
          className="min-w-0 space-y-4 rounded-xl border border-slate-300 bg-white p-4 drop-shadow sm:p-5"
        >
          <h2 id="newTodoHeading" className="text-lg font-bold">
            新しいタスクの追加
          </h2>

          <div>
            <label className="mb-1 block text-sm font-bold" htmlFor="newTodoName">
              名前
            </label>
            <input
              id="newTodoName"
              name="todoName"
              type="text"
              required
              value={newTodoName}
              onChange={updateNewTodoName}
              aria-invalid={showNewTodoNameError}
              aria-describedby={
                showNewTodoNameError ? "newTodoNameError" : undefined
              }
              className={twMerge(
                "w-full min-w-0 rounded-md border border-gray-300 px-3 py-2",
                showNewTodoNameError && "border-red-500 outline-red-500",
              )}
              placeholder="2文字以上、32文字以内で入力してください"
            />
            {showNewTodoNameError && (
              <div
                id="newTodoNameError"
                aria-live="polite"
                className="mt-1 flex items-center space-x-1 text-sm font-medium text-red-500"
              >
                <FontAwesomeIcon
                  icon={faTriangleExclamation}
                  className="mr-0.5"
                />
                <div>{newTodoNameError}</div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-bold" htmlFor="deadline">
              期限
            </label>
            <div className="flex flex-col gap-2">
              <input
                type="datetime-local"
                id="deadline"
                name="deadline"
                value={
                  newTodoDeadline
                    ? dayjs(newTodoDeadline).format("YYYY-MM-DDTHH:mm")
                    : ""
                }
                onChange={updateDeadline}
                className="w-full max-w-full min-w-0 rounded-md border border-gray-300 px-2.5 py-1.5"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { hours: 23, minutes: 59, label: "23:59" },
                  { hours: 13, minutes: 0, label: "13:00" },
                ].map(({ hours, minutes, label }) => {
                  const isSelected =
                    newTodoDeadline !== null &&
                    newTodoDeadline.getHours() === hours &&
                    newTodoDeadline.getMinutes() === minutes;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setDeadlineTime(hours, minutes)}
                      className={twMerge(
                        "cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                        isSelected
                          ? "border-indigo-500 bg-indigo-500 text-white"
                          : "border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200",
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
                {newTodoDeadline !== null && (
                  <button
                    type="button"
                    onClick={() => setNewTodoDeadline(null)}
                    className="cursor-pointer rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                  >
                    クリア
                  </button>
                )}
              </div>
            </div>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-bold">提出</legend>
            <div className="flex flex-wrap gap-2">
              {([
                { value: null,        label: "なし" },
                { value: "paper",     label: "紙" },
                { value: "teams",     label: "Teams" },
                { value: "classroom", label: "Classroom" },
              ] as { value: "paper" | "teams" | "classroom" | null; label: string }[]).map(({ value, label }) => (
                <label
                  key={String(value)}
                  className={twMerge(
                    "flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1 text-sm transition-colors",
                    newTodoSubmit === value
                      ? "border-indigo-500 bg-indigo-50 font-medium text-indigo-700"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <input
                    type="radio"
                    name="submissionGroup"
                    value={String(value)}
                    checked={newTodoSubmit === value}
                    onChange={() => setNewTodoSubmit(value)}
                    className="accent-indigo-500"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="pt-1">
            <button
              type="submit"
              disabled={isNewTodoNameInvalid}
              className={twMerge(
                "w-full cursor-pointer rounded-md px-4 py-2",
                "bg-indigo-500 font-bold text-white hover:bg-indigo-600",
                "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-indigo-500",
              )}
            >
              追加
            </button>
          </div>
        </form>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-slate-600">並び替え：</span>
        <button
          type="button"
          onClick={sortCreatedAt}
          className={twMerge(
            "cursor-pointer rounded-md bg-slate-200 px-3 py-1 text-sm font-medium text-slate-700 hover:bg-slate-300",
            activeSort === "createdAt" && "ring-2 ring-slate-400 ring-offset-1",
          )}
        >
          作成日
        </button>
        <button
          type="button"
          onClick={sortDeadline}
          className={twMerge(
            "cursor-pointer rounded-md bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700 hover:bg-blue-200",
            activeSort === "deadline" && "ring-2 ring-blue-400 ring-offset-1",
          )}
        >
          期限
        </button>
        <button
          type="button"
          onClick={sortSubmit}
          className={twMerge(
            "cursor-pointer rounded-md bg-purple-100 px-3 py-1 text-sm font-medium text-purple-700 hover:bg-purple-200",
            activeSort === "submit" && "ring-2 ring-purple-400 ring-offset-1",
          )}
        >
          提出方法
        </button>
      </div>

      <TodoList todos={todos} updateIsDone={updateIsDone} remove={remove} />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={removeCompletedTodos}
          disabled={completedCount === 0}
          className={twMerge(
            "cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium",
            "bg-rose-500 text-white hover:bg-rose-600",
            "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-rose-500",
          )}
        >
          完了済み{completedCount > 0 ? ` (${completedCount})` : ""}
        </button>
        <button
          type="button"
          onClick={() => setShowTrash((prev) => !prev)}
          className={twMerge(
            "cursor-pointer rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
            showTrash
              ? "border-slate-600 bg-slate-700 text-white hover:bg-slate-800"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
          )}
        >
          {showTrash ? "完了済みを隠す" : `完了済みを表示 (${trashedTodos.length})`}
        </button>
      </div>

      {showTrash && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-700">
              完了済みのタスク
            </h2>
          </div>
          {trashedTodos.length === 0 ? (
            <p className="text-sm text-slate-500">完了されたタスクはありません。</p>
          ) : (
            <ul className="space-y-2">
              {trashedTodos.map((todo) => (
                <li
                  key={todo.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-2"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="truncate font-medium text-slate-600">
                      {todo.name}
                    </span>
                    {todo.submit && submitLabels[todo.submit] && (
                      <span
                        className={twMerge(
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          submitLabels[todo.submit].className,
                        )}
                      >
                        {submitLabels[todo.submit].text}
                      </span>
                    )}
                    {todo.deadline && (
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <FontAwesomeIcon icon={faClock} />
                        {dayjs(todo.deadline).format("YYYY/MM/DD HH:mm")}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeTrashedTodo(todo.id)}
                    aria-label={`${todo.name}を削除`}
                    className={twMerge(
                      "shrink-0 cursor-pointer rounded-md px-2 py-1 text-xs font-bold",
                      "bg-rose-300 text-white hover:bg-rose-500",
                    )}
                  >
                    削除
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default App;
