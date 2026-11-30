export type Todo = {
    id: string;
    name: string;
    isDone: boolean;
    deadline: Date | null;
    createdAt: Date;
    submit: "paper" | "teams" | "classroom" | null;
};